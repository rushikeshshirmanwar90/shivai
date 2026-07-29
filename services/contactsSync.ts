import * as Contacts from 'expo-contacts';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Linking } from 'react-native';
import { authenticatedFetch } from '@/lib/api';

// Re-upload the phone book at most once per day so the admin panel stays fresh
// without re-sending it on every app open / foreground.
const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * The OS only shows its permission sheet a limited number of times (once on
 * iOS, twice on Android). After that `canAskAgain` is false and
 * `requestPermissionsAsync` resolves instantly without any UI — so the only way
 * to "ask again" is our own dialog pointing at Settings.
 *
 * We show that dialog once per app session (reset on cold start) instead of
 * once per day, so a customer who denied access is asked again the next time
 * they open the app.
 */
let askedThisSession = false;

// Guard against overlapping runs (home mount + app foreground can fire together).
let inFlight: Promise<SyncResult> | null = null;

export type SyncResult =
  | 'synced'
  | 'skipped-throttled'
  | 'skipped-no-customer'
  | 'denied'
  | 'failed';

interface CleanContact {
  name: string;
  phoneNumbers: string[];
  emails: string[];
}

/**
 * Collapse a phone number to just its significant digits so the same number
 * written as "+91 98765 43210", "098765 43210" and "9876543210" dedupes to one.
 */
const phoneKey = (n: string) => {
  const digits = (n || '').replace(/\D/g, '');
  // Keep the last 10 digits (India numbers) so country-code variants match.
  return digits.length > 10 ? digits.slice(-10) : digits;
};

/**
 * Turn the raw expo-contacts payload into a clean, de-duplicated list.
 * - phone numbers / emails within a contact are trimmed and de-duped
 * - whole contacts that share the same name + phone signature are merged so the
 *   admin panel (and the upload) don't carry linked-account duplicates
 */
const buildContacts = (raw: Contacts.Contact[]): CleanContact[] => {
  const byKey = new Map<string, CleanContact>();

  for (const c of raw || []) {
    // Android contacts saved as "number only" have no name; fall back to the
    // other name fields before giving up so they still land with a label.
    const name = (
      c.name ||
      [c.firstName, c.middleName, c.lastName].filter(Boolean).join(' ') ||
      c.company ||
      ''
    ).trim();

    const phoneNumbers = Array.from(
      new Map(
        (c.phoneNumbers || [])
          .map((p) => (p.number || '').trim())
          .filter((n) => n !== '')
          .map((n) => [phoneKey(n), n])
      ).values()
    );

    const emails = Array.from(
      new Set(
        (c.emails || [])
          .map((e) => (e.email || '').trim().toLowerCase())
          .filter((e) => e !== '')
      )
    );

    if (!name && phoneNumbers.length === 0) continue;

    // Signature: same person if name + primary phone match.
    const sig = `${name.toLowerCase()}|${phoneNumbers.map(phoneKey).sort().join(',')}`;
    const existing = byKey.get(sig);
    if (existing) {
      existing.phoneNumbers = Array.from(new Set([...existing.phoneNumbers, ...phoneNumbers]));
      existing.emails = Array.from(new Set([...existing.emails, ...emails]));
    } else {
      byKey.set(sig, { name, phoneNumbers, emails });
    }
  }

  return Array.from(byKey.values());
};

/**
 * Our own "please turn it on" dialog, used when the OS refuses to prompt again.
 * Shown at most once per app session so re-entering the foreground doesn't nag.
 */
const askAgainViaSettings = (title: string, message: string) => {
  if (askedThisSession) return;
  askedThisSession = true;

  Alert.alert(title, message, [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open Settings', onPress: () => Linking.openSettings() },
  ]);
};

type Access = 'full' | 'limited' | 'denied';

/**
 * Resolve contacts access, re-prompting whenever the OS still allows it and
 * falling back to our Settings dialog when it doesn't.
 */
const ensureAccess = async (): Promise<Access> => {
  let perm = await Contacts.getPermissionsAsync();

  // Never asked, or Android's first denial → the OS will still show its sheet.
  if (perm.status !== 'granted' && perm.canAskAgain) {
    perm = await Contacts.requestPermissionsAsync();
  }

  if (perm.status === 'granted') {
    // iOS 18+ lets the user pick "Select Contacts…" (limited access). Apple owns
    // that sheet, so we take whatever we're given and nudge for full access.
    return perm.accessPrivileges === 'limited' ? 'limited' : 'full';
  }

  askAgainViaSettings(
    'Contacts access is off',
    'Shivai needs access to your contacts to keep your account up to date. Please enable Contacts for Shivai in Settings.'
  );
  return 'denied';
};

/**
 * Ask for contacts permission and upload the customer's phone book to the
 * backend. Safe to call fire-and-forget on login, on home mount and every time
 * the app returns to the foreground:
 * - overlapping calls share a single run
 * - a successful upload is throttled to once per SYNC_INTERVAL_MS per customer
 * - a denial records nothing, so the very next run asks again
 *
 * Pass `{ force: true }` to bypass the upload throttle (e.g. a manual "Sync
 * contacts" action).
 */
export async function syncContactsOnce(
  customerId?: string,
  customerName?: string,
  customerMobile?: string,
  options: { force?: boolean } = {}
): Promise<SyncResult> {
  if (!customerId) return 'skipped-no-customer';
  if (inFlight) return inFlight;

  inFlight = runSync(customerId, customerName, customerMobile, options.force === true).finally(
    () => {
      inFlight = null;
    }
  );
  return inFlight;
}

async function runSync(
  customerId: string,
  customerName: string | undefined,
  customerMobile: string | undefined,
  force: boolean
): Promise<SyncResult> {
  const syncedAtKey = `contactsSyncedAt:${customerId}`;

  try {
    if (!force) {
      const lastSynced = Number(await AsyncStorage.getItem(syncedAtKey)) || 0;
      if (Date.now() - lastSynced < SYNC_INTERVAL_MS) return 'skipped-throttled';
    }

    const access = await ensureAccess();
    // Nothing recorded on denial → the next app open asks again.
    if (access === 'denied') return 'denied';

    if (access === 'limited') {
      askAgainViaSettings(
        'Full contacts access needed',
        'Shivai can only see the contacts you selected. Please choose "Full Access" for contacts in Settings so nothing is missed.'
      );
    }

    // pageSize is intentionally omitted — expo-contacts returns the whole book
    // when it is unset, and paging would truncate large phone books.
    const { data } = await Contacts.getContactsAsync({
      fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
    });

    const contacts = buildContacts(data);

    // Permission granted but nothing to send → record the sync so we don't
    // re-read the (empty) book on every foreground.
    if (contacts.length === 0) {
      await AsyncStorage.setItem(syncedAtKey, String(Date.now()));
      return 'synced';
    }

    const res = await authenticatedFetch('api/customer/contacts', {
      method: 'POST',
      body: JSON.stringify({ customerId, customerName, customerMobile, contacts }),
    });
    const json = await res.json().catch(() => ({}));

    if (res.ok && json.success) {
      await AsyncStorage.setItem(syncedAtKey, String(Date.now()));
      return 'synced';
    }

    console.warn('Contacts upload rejected:', res.status, json?.message);
    return 'failed';
  } catch (e) {
    // Never let contact syncing break the app.
    console.warn('Contacts sync failed:', e);
    return 'failed';
  }
}
