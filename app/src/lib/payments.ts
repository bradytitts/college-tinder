import { Platform } from 'react-native';
import Purchases, { PRODUCT_CATEGORY, PurchasesPackage, PurchasesStoreProduct } from 'react-native-purchases';

// How ROOMIE takes money from students (Roomie+ and boosts).
//
// Apple and Google require in-app purchases for digital perks like these, so
// the money flows: student -> App Store / Google Play -> your bank account.
// RevenueCat (free under $2.5k/month in revenue) sits in the middle so one
// piece of code works on both stores and tells the app who has Roomie+.
//
// Setup steps are in docs/GETTING_PAID.md. Until the keys below are set, the
// app runs in demo mode: buttons work, nobody is charged.

const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
const ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';

/** The entitlement ID you create in RevenueCat for Roomie+. */
export const ENTITLEMENT = 'plus';
/** Product IDs to create in App Store Connect and Google Play Console. */
export const PRODUCT_PLUS_MONTHLY = 'roomie_plus_monthly';
export const PRODUCT_BOOST = 'roomie_boost_24h';

const key = Platform.OS === 'ios' ? IOS_KEY : Platform.OS === 'android' ? ANDROID_KEY : '';

/** True when real payments are switched on for this build. */
export const paymentsLive = key.length > 0;

let configured = false;

export function initPayments(userId?: string) {
  if (!paymentsLive || configured) return;
  Purchases.configure({ apiKey: key, appUserID: userId });
  configured = true;
}

export type BuyResult =
  | { ok: true; demo: boolean }
  | { ok: false; cancelled: boolean; message?: string };

function fail(e: unknown): BuyResult {
  const err = e as { userCancelled?: boolean; message?: string };
  if (err?.userCancelled) return { ok: false, cancelled: true };
  return { ok: false, cancelled: false, message: err?.message ?? 'Purchase failed. You were not charged.' };
}

/** Real price strings from the store, e.g. "$1.99". Falls back to null in demo mode. */
export async function storePrices(): Promise<{ plus: string | null; boost: string | null }> {
  if (!paymentsLive) return { plus: null, boost: null };
  try {
    const [plus, boost] = await Promise.all([findPlusPackage(), findBoost()]);
    return { plus: plus?.product.priceString ?? null, boost: boost?.priceString ?? null };
  } catch {
    return { plus: null, boost: null };
  }
}

async function findPlusPackage(): Promise<PurchasesPackage | null> {
  const offerings = await Purchases.getOfferings();
  const pkgs = offerings.current?.availablePackages ?? [];
  return pkgs.find((p) => p.product.identifier.startsWith(PRODUCT_PLUS_MONTHLY)) ?? pkgs[0] ?? null;
}

async function findBoost(): Promise<PurchasesStoreProduct | null> {
  const [p] = await Purchases.getProducts([PRODUCT_BOOST], PRODUCT_CATEGORY.NON_SUBSCRIPTION);
  return p ?? null;
}

export async function buyPlus(): Promise<BuyResult> {
  if (!paymentsLive) return { ok: true, demo: true };
  try {
    const pkg = await findPlusPackage();
    if (!pkg) return { ok: false, cancelled: false, message: 'Roomie+ is not available right now.' };
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    if (customerInfo.entitlements.active[ENTITLEMENT]) return { ok: true, demo: false };
    return { ok: false, cancelled: false, message: 'Payment went through but Roomie+ did not turn on. Tap Restore.' };
  } catch (e) {
    return fail(e);
  }
}

export async function buyBoost(): Promise<BuyResult> {
  if (!paymentsLive) return { ok: true, demo: true };
  try {
    const product = await findBoost();
    if (!product) return { ok: false, cancelled: false, message: 'Boosts are not available right now.' };
    await Purchases.purchaseStoreProduct(product);
    return { ok: true, demo: false };
  } catch (e) {
    return fail(e);
  }
}

/** Re-checks the store. Returns whether this person currently has Roomie+. */
export async function hasPlus(): Promise<boolean | null> {
  if (!paymentsLive) return null;
  try {
    const info = await Purchases.getCustomerInfo();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return null;
  }
}

export async function restore(): Promise<boolean | null> {
  if (!paymentsLive) return null;
  try {
    const info = await Purchases.restorePurchases();
    return !!info.entitlements.active[ENTITLEMENT];
  } catch {
    return null;
  }
}

/** Where students cancel (Apple and Google handle cancelling, not us). */
export const MANAGE_SUBSCRIPTION_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';
