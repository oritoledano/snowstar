/**
 * Snowstar / Mutra member API — accounts, favorites.
 *
 * Security posture:
 *  - passwords: HMAC-SHA256 with a server-side secret "pepper", then PBKDF2-SHA256
 *    at the platform-max 100k iterations with a 16-byte per-user salt. The pepper
 *    lives only in Worker secrets, never in D1 — so a database leak on its own
 *    can't be brute-forced offline. (Workers cap PBKDF2 at 100k, hence the pepper.)
 *  - sessions: 32 random bytes, stored SHA-256-hashed so a DB leak isn't replayable;
 *    delivered as HttpOnly + Secure + SameSite=Lax cookie (JS can never read it)
 *  - comparisons on secrets are constant-time
 *  - login/signup throttled per IP+email; generic errors so we never reveal
 *    whether an email is registered
 *  - same-origin only (the Worker shares the site's domain), plus an Origin check
 *    on writes as CSRF defence-in-depth alongside SameSite
 */

import { handleTrack, handleStats, handleJourney, sendDigest, handleDownload,
         listAlerts, setAlertsMuted, handleDemand } from './shared/analytics.js';
import { sendMail, resetEmail, welcomeEmail , myMessages, markMessageRead} from './shared/mail.js';
import { transcribeSubmission, suggestVersions, suggestTags } from './mutra/intake.js';
import { startOAuth, finishOAuth, facebookDataDeletion, claimHandoff, KILL_LEGACY_COOKIE } from './shared/oauth.js';
import { listWorks, saveWork, reorderWorks, deleteWork, uploadWorkFile,
         listLogos, saveLogo, reorderLogos, deleteLogo } from './studio/works.js';
import { resetPreview, resetApply, listArchive } from './shared/reset.js';
import { audienceCount, saveCampaign, testCampaign, listCampaigns,
         unsubscribe, drainCampaigns } from './shared/newsletter.js';
import { listTexts, saveText, listNotes, saveNote, deleteNote, storageReport, storageReclaim , evaluateStorageGate, joinWaitlist} from './shared/site.js';
import {listOverrides, saveOverride, uploadCover, listUses, saveUse,
         setOrigTitle, listOrigTitles, deleteTrack, undeleteTrack, tagTracks } from './mutra/catalog.js';
import { bulkEdit, bulkUndo, listBatches, bulkArtist } from './mutra/bulk.js';
import { listArtists, ensureArtists, saveArtist } from './mutra/artistreg.js';
import { listChannels, addChannel, removeChannel, allChannels, setChannelStatus } from './mutra/clearlist.js';
import { registerArtist, myUploads, uploadTrack, createSubmission,
         streamSubmission, listSubmissions, reviewSubmission, cleanupOrphanUploads,
         listArtistsAdmin, updateSubmission, bulkReview, bulkEditSubmissions,
         askSubmission, answerSubmission, deleteSubmission, deleteArtist ,
         uploadSubmissionArt} from './mutra/artists.js';
import { listOutbox, sendOutbox, myCredits, respondCredit, linkOnSignIn,
         listManagedArtists, createManagedArtist, countersignClaim, claimStatus, amendDeclaration, deleteOutbox, flushAutoMail } from './mutra/rights.js';
import { updateProfile, myDownloads, myFavoritesList, uploadAvatar, clearAvatar } from './shared/profile.js';
import { updateMember, deleteMember, memberDetail, deleteSelf } from './shared/members.js';
import { startCheckout, handleReturn, listStale, hypStatus } from './shared/hyp.js';
import { stashArtists, stashScanStart, stashScanGet, stashMine,
         stashCouponCheck, stashCouponCreate, stashCheckout, stashAdmin,
         stashCatalog, stashCatalogDelete, stashCatalogManual, stashCatalogImport,
         stashDeezerSearch, stashDeezerImport, stashCatalogScan,
         stashRegistrations, stashRegistrationSet } from './snowstash/snowstash.js';
import { streamdawCheckout, streamdawDownload, myStreamdaw,
         streamdawCouponCheck, streamdawCouponCreate, streamdawPresenceToken, streamdawTurn,
         streamdawAdmin, streamdawRelease, streamdawReconcile,
         streamdawActivate, streamdawActivationStatus, streamdawActivationIssue,
         streamdawMinterPending, streamdawMinterIssue, streamdawDeactivate, mintWaiting,
         streamdawReport, streamdawReports, streamdawDownloadFree,
         streamdawLiveRegister, streamdawLiveStatus, streamdawLivePage, streamdawLiveCleanup } from './streamdaw/streamdaw.js';
import { streamdawPrices, streamdawSubCancel, streamdawSubResume, streamdawSubCancelLink, streamdawSubByToken,
         streamdawSubAdmin, streamdawLicenceRefresh, streamdawRenewals } from './streamdaw/streamdaw-subs.js';
import { streamdawTelemetry, streamdawUsage, streamdawHealth, streamdawHealthStream,
         streamdawTelemetryCleanup } from './streamdaw/streamdaw-telemetry.js';
import { streamdawMacLink, streamdawMacStatus } from './streamdaw/streamdaw-macs.js';
// Audioctor (2026-10-21): its own modules and tables, StreamDAW's money path untouched (audioctor*.js).
import { audioctorCheckout, audioctorDownload, audioctorDownloadFree, audioctorLatest, audioctorModel, myAudioctor, audioctorCouponCheck, audioctorCouponCreate,
         audioctorAdmin, audioctorReconcile, audioctorActivate, audioctorActivationStatus,
         audioctorActivationIssue, audioctorDeactivate, mintWaiting as audioctorMintWaiting } from './audioctor/audioctor.js';
import { audioctorPrices, audioctorSubCancel, audioctorSubResume, audioctorSubCancelLink, audioctorSubByToken,
         audioctorSubAdmin, audioctorLicenceRefresh, audioctorRenewals } from './audioctor/audioctor-subs.js';
// Creem, the merchant of record since 2026-11-11 (creem.js; Audioctor's side in audioctor-creem.js).
import { creemWebhook, creemSetup } from './shared/creem.js';
import { on as audioctorCreemOn, portal as audioctorCreemPortal, renewalNotices as audioctorCreemRenewalNotices } from './audioctor/audioctor-creem.js';
import { routed as streamdawCreemOn, checkout as streamdawCreemCheckout, prices as streamdawCreemPrices,
         portal as streamdawCreemPortal, couponCheck as streamdawCreemCouponCheck } from './streamdaw/creem-streamdaw.js';
import { streamdawUpdateCheck, streamdawBundleFile, streamdawUpdatesAdmin,
         streamdawUpdatesCleanup } from './streamdaw/streamdaw-updates.js';
import { createRequest, myLicences, listQueue, recordPayment,
         grantFromDashboard, revokeLicence, declineRequest , remindExpiring} from './mutra/licensing.js';
import { handleStream } from './mutra/stream.js';
import { getClasses, setClasses } from './mutra/pricing.js';
import { listJobs, saveJob, exportJobs } from './studio/jobs.js';
import { interpretBrief } from './mutra/agent.js';
// the dashboard's own assistant: a model picks one of a fixed list of skills, nothing more
import { assistantAsk } from './shared/assistant.js';
import { listStacks, saveStack } from './mutra/stacks.js';
import { sharePage } from './mutra/share.js';
// Per-work share links, /w/<id>: one piece of Selected work, with its own card
import { workSharePage } from './studio/share-work.js';
// Visits: one row per visit, with its path, its dwell and where it ended (visits.js)
import { listVisits } from './shared/visits.js';
// every real transaction across every vertical, one rule, stated per row (money.js)
import { moneyAll } from './shared/money.js';
// "this went wrong", from inside Audioctor (audioctor-reports.js)
import { audioctorReport, audioctorReports } from './audioctor/audioctor-reports.js';
// What every platform, store and page still owes, for the dashboard (shared/ledger.js)
import { opsLedger, opsNotes } from './shared/ledger.js';
// "Sign in" from inside Audioctor: the device sign-in that hands the app its key (audioctor-connect.js)
import { connectStart as audioctorConnectStart, connectInfo as audioctorConnectInfo, connectApprove as audioctorConnectApprove,
         connectPoll as audioctorConnectPoll } from './audioctor/audioctor-connect.js';
// Apple's server notifications for Audioctor's App Store subscriptions (iPhone and Mac App Store; audioctor-appstore.js)
import { appstoreNotification } from './audioctor/audioctor-appstore.js';
// How every Audioctor app is used (a daily count, no content), and a plan given by hand (audioctor-usage.js)
import { audioctorUsage, audioctorUsageAdmin, audioctorGift, audioctorGiftEnd, audioctorGifts } from './audioctor/audioctor-usage.js';
// Tests (A/B) and a new copy's first steps: what the apps tell, which version each copy gets, the dashboard's Tests tab
import { audioctorAb, audioctorAbAdmin, audioctorAbTest } from './audioctor/audioctor-ab.js';
// A gift link: a code made in the dashboard, taken on the site by whoever has the link (audioctor-gift.js)
import { giftCodeCreate, giftCodeEnd, giftCodes, giftLook, giftTake } from './audioctor/audioctor-gift.js';
import { listTrash, emptyTrash, restoreFromTrash } from './mutra/trash.js';
import { reassignOwner, getOwner } from './mutra/ownership.js';
import { listProfiles, saveProfile, uploadArtistPhoto, setManager, deleteProfile, approveClaim,
         myProfile, publicArtist } from './mutra/artistprofile.js';
import { listCoupons, saveCoupon, checkCoupon , firstLicenceOffer} from './shared/coupons.js';
import { listInvoices, issueInvoice, retryInvoice, whoami, previewInvoice, pinBusiness, skipInvoice } from './mutra/greeninvoice.js';
import { listCollections, saveCollection, setCollectionTracks, uploadCollectionArt } from './mutra/collections.js';
import { listEarnings, settleEarnings, myEarnings, saveTerms } from './mutra/earnings.js';
import { certificate } from './mutra/certificate.js';
import { submitContact, listMessages, setMessageStatus } from './mutra/contact.js';
import { publicUser } from './shared/user.js';
import { pbkdf2, safeEqual, randB64, sha256b64, ipTag, PBKDF2_ITERS } from './shared/crypto.js';
import { currentUser, readCookies, peekUser } from './shared/session.js';
import { recordRequest, healthReport, pruneReqLog } from './shared/health.js';
import { fxEndpoint, refreshRates } from './shared/fx.js';
import { DemoRoom, streamdawDemoSocket } from './streamdaw/streamdaw-demo-room.js';
import { privacyCleanup } from './shared/retention.js';
// The demo's studio rooms are Durable Objects: the runtime finds their class among the exports.
export { DemoRoom };

const SESSION_DAYS = 60;
const MAX_ATTEMPTS = 8;          // per window
const ATTEMPT_WINDOW = 15 * 60;  // 15 minutes
const RESET_MINUTES = 45;        // how long a password-reset link stays good
const VALID_TOKEN = /^[A-Za-z0-9_-]{20,120}$/;
const ALLOWED_ORIGINS = ['https://snowstar.company', 'https://www.snowstar.company'];

const now = () => Math.floor(Date.now() / 1000);

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

/** URL-safe random token, for things that travel in a link. */
const randToken = (n) => randB64(n).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const validEmail = (e) =>
  typeof e === 'string' && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

/** Which Snowstar product a set of favorites belongs to. */
const PRODUCTS = new Set(['mutra', 'snowstar', 'snowstash', 'streamdaw']);
const product = (v) => (PRODUCTS.has(v) ? v : 'mutra');

const favoritesFor = async (env, userId, prod) => {
  const r = await env.DB.prepare(
    'SELECT slug FROM favorites WHERE user_id = ? AND product = ? ORDER BY created_at DESC'
  ).bind(userId, prod).all();
  return (r.results || []).map((row) => row.slug);
};

/** Rate limiter keyed on IP + action + email, backed by D1. The bucket is stored as a keyed
 *  tag of that key (crypto.js ipTag, 2026-10-14): `attempts` holds no IP and no email, and
 *  its rows go a day after their window (retention.js). */
const bucketOf = async (env, key) => 'k:' + await ipTag(env, key, 'attempt');
async function throttle(env, key) {
  const t = now(), bucket = await bucketOf(env, key);
  const row = await env.DB.prepare('SELECT count, reset_at FROM attempts WHERE bucket = ?').bind(bucket).first();
  if (row && row.reset_at > t) {
    if (row.count >= MAX_ATTEMPTS) return false;
    await env.DB.prepare('UPDATE attempts SET count = count + 1 WHERE bucket = ?').bind(bucket).run();
  } else {
    await env.DB.prepare(
      'INSERT INTO attempts (bucket, count, reset_at) VALUES (?, 1, ?) ' +
      'ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at'
    ).bind(bucket, t + ATTEMPT_WINDOW).run();
  }
  return true;
}

async function clearThrottle(env, key) {
  await env.DB.prepare('DELETE FROM attempts WHERE bucket = ?').bind(await bucketOf(env, key)).run();
}

/**
 * One session for the whole of Snowstar.
 *
 * `Domain=snowstar.company` widens the cookie from host-only to the apex plus
 * every subdomain, so a future product at e.g. app.snowstar.company shares the
 * same signed-in user. Changing this later would sign everyone out, which is
 * why it's set now while the account list is still small.
 */
function sessionCookie(token, maxAgeSec) {
  const parts = [
    `ss_session=${token}`,
    'Domain=snowstar.company',
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ];
  return parts.join('; ');
}


/** Auth success response: fresh session cookie + eviction of the legacy one. */
function authed(data, status, cookie) {
  const res = json(data, status, { 'set-cookie': cookie });
  res.headers.append('set-cookie', KILL_LEGACY_COOKIE);
  return res;
}

/** CSRF defence-in-depth: state-changing requests must come from our own origin. */
function originOk(req) {
  const o = req.headers.get('origin');
  if (!o) return true; // same-origin form/fetch without Origin (rare); SameSite still guards
  return ALLOWED_ORIGINS.includes(o);
}

async function handle(req, env, ctx) {
  const url = new URL(req.url);
  if (url.pathname.startsWith('/t/')) return sharePage(req, env, url);
  // One piece of Selected work, shareable on its own (share-work.js)
  if (url.pathname.startsWith('/w/')) return workSharePage(req, env, url);
  // StreamDAW live links: on to the Mac's tunnel, or a page that waits for it (streamdaw.js).
  if (url.pathname.startsWith('/live/')) return streamdawLivePage(req, env, url);
  const path = url.pathname.replace(/^\/api/, '') || '/';
  const method = req.method.toUpperCase();
  const ip = req.headers.get('cf-connecting-ip') || 'unknown';

  /* Two endpoints are cross-origin by design.
     /streamdaw/presence-token is called by the stream.snowstar.company player
     and does its own CORS + origin allowlist; it is a read.
     /n/u is the one-click unsubscribe. Gmail and Outlook POST to it from their
     own infrastructure with no Origin header at all, so the CSRF guard would
     have rejected exactly the button the List-Unsubscribe header exists to
     offer — compliant in the source and broken in the inbox. It carries a
     single-use random token and only ever removes somebody from a list, which
     is the one direction a forged request could not be used to harm anybody. */
  // /streamdaw/report is posted from the plug-in's own WebView and from the listener
  // page — neither shares this origin. Safe to exempt: it is anonymous, takes no
  // authenticated action, and is rate limited by ip hash. The worst a forged post
  // achieves is a junk row.
  // /streamdaw/telemetry and /streamdaw/usage are posted by StreamDAW relays on users' Macs,
  // which send no Origin at all. Anonymous, shaped and clamped (streamdaw-telemetry.js); the
  // worst a forged post achieves is a junk stream row that ages out of the 24-hour view.
  // /streamdaw/live/register is posted by the same relays (no Origin, no cookie): it carries the
  // Mac's own bearer secret and only ever moves that Mac's link (streamdaw.js).
  // /streamdaw/turn: the same relays, the same bearer secret; it only hands that Mac TURN credentials.
  // /streamdaw/macs/status: the same relays; it answers only whether that machine ID is connected to an account.
  // /audioctor/usage: every Audioctor app, once a day (no cookie); it only writes that copy's own counts.
  const CSRF_EXEMPT = new Set(['/streamdaw/presence-token', '/streamdaw/report', '/audioctor/report', '/streamdaw/telemetry', '/streamdaw/usage', '/streamdaw/live/register', '/streamdaw/turn', '/streamdaw/macs/status', '/creem/webhook', '/n/u', '/audioctor/connect/start', '/audioctor/connect/poll', '/appstore/notifications', '/audioctor/usage']);
  if (method !== 'GET' && !CSRF_EXEMPT.has(path) && !originOk(req))
    return json({ error: 'bad_origin' }, 403);

  // ── social sign-in ──
  const oauth = path.match(/^\/auth\/(google|facebook)(\/callback)?$/);
  if (oauth && method === 'GET') {
    return oauth[2] ? finishOAuth(req, env, oauth[1]) : startOAuth(req, env, oauth[1]);
  }
  // Facebook requires this endpoint to exist before it will approve the app
  if (path === '/facebook/data-deletion' && method === 'POST') return facebookDataDeletion(req, env);
  if (path === '/auth/claim' && method === 'POST') return claimHandoff(req, env);

  // ── analytics beacon (anonymous, no auth) ──
  if (path === '/track' && method === 'POST') return handleTrack(req, env, ctx);
  // Exchange rates. Public and cacheable: it decorates prices, it does not set them.
  if (path === '/fx' && method === 'GET') return fxEndpoint(req, env, ctx);

  // ── owner-only stats ──
  if (path === '/stats' && method === 'GET') return handleStats(req, env, await currentUser(req, env));
  if (path === '/demand' && method === 'GET') return handleDemand(req, env, await currentUser(req, env));
  if (path === '/journey' && method === 'GET') return handleJourney(req, env, await currentUser(req, env));
  // the whole visit in one row: arrival, length, path, where they lingered, where they left
  if (path === '/visits' && method === 'GET') return listVisits(req, env, await currentUser(req, env));
  if (path === '/money' && method === 'GET') return moneyAll(req, env, await currentUser(req, env));
  if (path === '/alerts' && method === 'GET') return listAlerts(env, await currentUser(req, env));
  if (path === '/alerts/mute' && method === 'POST') return setAlertsMuted(req, env, await currentUser(req, env));
  if (path === '/health' && method === 'GET') return healthReport(env, await currentUser(req, env), url);

  // ── member download (the one thing that needs an account) ──
  // Playback is public and clean; downloading is gated and watermarked.
  if (path === '/stream' && (method === 'GET' || method === 'HEAD')) return handleStream(req, env);
  if (path === '/download' && method === 'GET') return handleDownload(req, env, await currentUser(req, env));

  // ── portfolio works: public read, owner-only writes ──
  if (path === '/works' && method === 'GET') return listWorks(env);
  if (path === '/works' && method === 'POST') return saveWork(req, env, await currentUser(req, env), ctx);
  if (path === '/works/reorder' && method === 'POST') return reorderWorks(req, env, await currentUser(req, env));
  if (path === '/works/delete' && method === 'POST') return deleteWork(req, env, await currentUser(req, env), ctx);
  if (path === '/works/upload' && method === 'PUT') return uploadWorkFile(req, env, await currentUser(req, env), url);

  // ── artist submissions: upload behind login, owner review before the catalog ──
  if (path === '/artist/register' && method === 'POST') return registerArtist(req, env, await currentUser(req, env));
  if (path === '/artist/uploads' && method === 'GET') return myUploads(env, await currentUser(req, env));
  if (path === '/artist/upload' && method === 'PUT') return uploadTrack(req, env, await currentUser(req, env), url);
  if (path === '/artist/submissions' && method === 'POST') return createSubmission(req, env, await currentUser(req, env), ctx);
  if (path === '/artist/file' && method === 'GET') return streamSubmission(req, env, await currentUser(req, env), url);
  if (path === '/artists' && method === 'GET') return listArtistsAdmin(env, await currentUser(req, env));
  if (path === '/waitlist' && method === 'POST') return joinWaitlist(req, env);
  /* Clearing test data. Preview is a GET and changes nothing; apply needs the
     count preview returned, so a stale screen cannot clear what it never saw. */
  /* The newsletter. Unsubscribe is public and answers GET and POST — Gmail's
     one-click button sends a POST that no human ever sees. */
  if (path === '/n/u') return unsubscribe(req, env, url);
  if (path === '/newsletter' && method === 'GET') return listCampaigns(env, await currentUser(req, env));
  if (path === '/newsletter' && method === 'POST') return saveCampaign(req, env, await currentUser(req, env));
  if (path === '/newsletter/audience' && method === 'GET') return audienceCount(env, await currentUser(req, env), url);
  if (path === '/newsletter/test' && method === 'POST') return testCampaign(req, env, await currentUser(req, env));
  if (path === '/reset/preview' && method === 'GET') return resetPreview(env, await currentUser(req, env), url);
  if (path === '/reset/apply' && method === 'POST') return resetApply(req, env, await currentUser(req, env));
  if (path === '/reset/archive' && method === 'GET') return listArchive(env, await currentUser(req, env));
  if (path === '/storage' && method === 'GET') return storageReport(env, await currentUser(req, env));
  if (path === '/storage/reclaim' && method === 'POST') return storageReclaim(req, env, await currentUser(req, env));
  // rejected uploads land in trash/ and are emptied deliberately, never silently
  if (path === '/storage/trash' && method === 'GET') return listTrash(env, await currentUser(req, env));
  if (path === '/storage/trash' && method === 'DELETE') return emptyTrash(req, env, await currentUser(req, env), url);
  if (path === '/storage/trash/restore' && method === 'POST') return restoreFromTrash(req, env, await currentUser(req, env));
  // what a licence earned and who it is owed to. Records payouts; never makes them.
  if (path === '/earnings' && method === 'GET') return listEarnings(env, await currentUser(req, env));
  if (path === '/earnings/settle' && method === 'POST') return settleEarnings(req, env, await currentUser(req, env));
  if (path === '/earnings/terms' && method === 'POST') return saveTerms(req, env, await currentUser(req, env));
  if (path === '/earnings/mine' && method === 'GET') return myEarnings(env, await currentUser(req, env));
  // removing a track: audio to trash, slug onto the deleted list, both reversible
  if (path === '/tracks' && method === 'DELETE') return deleteTrack(req, env, await currentUser(req, env), url);
  if (path === '/tracks/undelete' && method === 'POST') return undeleteTrack(req, env, await currentUser(req, env));
  // packs and characters — named groups of tracks. Reads are public so the
  // catalogue can show the shelf; writes are the owner's.
  if (path === '/collections' && method === 'GET') return listCollections(env, await currentUser(req, env), url);
  if (path === '/collections' && method === 'POST') return saveCollection(req, env, await currentUser(req, env));
  if (path === '/collections/tracks' && method === 'POST') return setCollectionTracks(req, env, await currentUser(req, env));
  if (path === '/collections/art' && method === 'PUT') return uploadCollectionArt(req, env, await currentUser(req, env), url);
  // discount codes. /check is public so the funnel can preview a code; the
  // discount itself is only ever applied server-side at grant time.
  if (path === '/coupons' && method === 'GET') return listCoupons(env, await currentUser(req, env));
  if (path === '/coupons' && method === 'POST') return saveCoupon(req, env, await currentUser(req, env));
  if (path === '/coupons/check' && method === 'POST') return checkCoupon(req, env);
  /* What this visitor is owed, if anything. Signed-in only and scoped to them,
     so the banner can stop claiming a discount the backend cannot give. */
  if (path === '/coupons/offer' && method === 'GET') {
    const u = await currentUser(req, env);
    return json({ offer: u ? await firstLicenceOffer(env, u) : null });
  }

  if (path === '/invoices/whoami' && method === 'GET') return whoami(env, await currentUser(req, env));
  if (path === '/invoices' && method === 'GET') return listInvoices(env, await currentUser(req, env));
  if (path === '/invoices/pin' && method === 'POST') return pinBusiness(req, env, await currentUser(req, env));
  if (path === '/invoices/preview' && method === 'POST') return previewInvoice(req, env, await currentUser(req, env));
  if (path === '/invoices/issue' && method === 'POST') return issueInvoice(req, env, await currentUser(req, env));
  if (path === '/invoices/skip' && method === 'POST') return skipInvoice(req, env, await currentUser(req, env));
  if (path === '/invoices/retry' && method === 'POST') return retryInvoice(req, env, await currentUser(req, env));
  // artist profiles — one language for account artists and managed ones alike
  if (path === '/artist/public' && method === 'GET') return publicArtist(env, url);
  if (path === '/artist/profile' && method === 'GET') return myProfile(env, await currentUser(req, env));
  if (path === '/artist/submissions/update' && method === 'POST') return updateSubmission(req, env, await currentUser(req, env));
  if (path === '/artists/profiles' && method === 'GET') return listProfiles(env, await currentUser(req, env));
  if (path === '/artists/profiles' && method === 'POST') return saveProfile(req, env, await currentUser(req, env));
  if (path === '/artists/photo' && method === 'PUT') return uploadArtistPhoto(req, env, await currentUser(req, env), url);
  if (path === '/artists/profiles' && method === 'DELETE') return deleteProfile(req, env, await currentUser(req, env), url);
  if (path === '/artists/managers' && method === 'POST') return setManager(req, env, await currentUser(req, env));
  if (path === '/artists/claim' && method === 'POST') return approveClaim(req, env, await currentUser(req, env));
  // who a published upload belongs to, and moving it to another account
  if (path === '/tracks/owner' && method === 'GET') return getOwner(req, env, await currentUser(req, env), url);
  if (path === '/tracks/owner' && method === 'POST') return reassignOwner(req, env, await currentUser(req, env));
  if (path === '/submissions' && method === 'GET') return listSubmissions(env, await currentUser(req, env), url);
  if (path === '/submissions/review' && method === 'POST') {
    const r = await reviewSubmission(req, env, await currentUser(req, env));
    ctx.waitUntil(flushAutoMail(env));      // approvals and rejections go on their own
    return r;
  }
  if (path === '/submissions/bulk-review' && method === 'POST') {
    const r = await bulkReview(req, env, await currentUser(req, env));
    ctx.waitUntil(flushAutoMail(env, 200)); // a bulk decision must not leave 30 mails waiting
    return r;
  }
  // A question is the third answer to "approve or reject?", and it is the one
  // that keeps a track moving instead of killing it.
  if (path === '/submissions/ask' && method === 'POST') {
    const r = await askSubmission(req, env, await currentUser(req, env));
    ctx.waitUntil(flushAutoMail(env));
    return r;
  }
  if (path === '/artist/artwork' && method === 'PUT') return uploadSubmissionArt(req, env, await currentUser(req, env), url);
  if (path === '/artist/answer' && method === 'POST') return answerSubmission(req, env, await currentUser(req, env));
  if (path === '/submissions/delete' && method === 'POST') return deleteSubmission(req, env, await currentUser(req, env));
  if (path === '/artists/delete' && method === 'POST') return deleteArtist(req, env, await currentUser(req, env));
  if (path === '/submissions/bulk-edit' && method === 'POST') return bulkEditSubmissions(req, env, await currentUser(req, env));
  if (path === '/intake/transcribe' && method === 'POST') return transcribeSubmission(req, env, await currentUser(req, env));
  if (path === '/catalog/tag' && method === 'POST') return tagTracks(req, env, await currentUser(req, env));
  if (path === '/intake/tags' && method === 'POST') return suggestTags(req, env, await currentUser(req, env));
  if (path === '/intake/versions' && method === 'GET') return suggestVersions(env, await currentUser(req, env), url);

  // ── rights layer: credits, claims, managed artists, owner-gated mail ──
  if (path === '/credits' && method === 'GET') return myCredits(env, await currentUser(req, env));
  if (path === '/credits/respond' && method === 'POST') return respondCredit(req, env, await currentUser(req, env));
  if (path === '/claim' && method === 'GET') return claimStatus(env, await currentUser(req, env));
  if (path === '/claim' && method === 'POST') return countersignClaim(req, env, await currentUser(req, env));
  if (path === '/managed-artists' && method === 'GET') return listManagedArtists(env, await currentUser(req, env));
  if (path === '/managed-artists' && method === 'POST') return createManagedArtist(req, env, await currentUser(req, env));
  if (path === '/mailbox' && method === 'GET') return listOutbox(env, await currentUser(req, env));
  if (path === '/mailbox/send' && method === 'POST') return sendOutbox(req, env, await currentUser(req, env));
  if (path === '/mailbox/delete' && method === 'POST') return deleteOutbox(req, env, await currentUser(req, env));

  // ── site editor: text overrides (public read) + owner markup notes ──
  if (path === '/submissions/amend' && method === 'POST') return amendDeclaration(req, env, await currentUser(req, env));
  if (path === '/artistreg' && method === 'GET') return listArtists(env);
  if (path === '/artistreg/ensure' && method === 'POST') return ensureArtists(req, env, await currentUser(req, env));
  if (path === '/artistreg/save' && method === 'POST') return saveArtist(req, env, await currentUser(req, env));
  if (path === '/channels' && method === 'GET') return listChannels(env, await currentUser(req, env));
  if (path === '/channels' && method === 'POST') return addChannel(req, env, await currentUser(req, env));
  if (path === '/channels/remove' && method === 'POST') return removeChannel(req, env, await currentUser(req, env));
  if (path === '/channels/all' && method === 'GET') return allChannels(env, await currentUser(req, env));
  if (path === '/channels/status' && method === 'POST') return setChannelStatus(req, env, await currentUser(req, env));
  if (path === '/avatar' && method === 'PUT') return uploadAvatar(req, env, await currentUser(req, env), url);
  if (path === '/avatar/clear' && method === 'POST') return clearAvatar(req, env, await currentUser(req, env));
  if (path === '/tracks' && method === 'GET') return listOverrides(env);
  if (path === '/tracks' && method === 'POST') return saveOverride(req, env, await currentUser(req, env));
  // Bulk: dry-run by default, snapshotted so every batch is undoable.
  if (path === '/tracks/bulk' && method === 'POST') return bulkEdit(req, env, await currentUser(req, env));
  if (path === '/tracks/bulk/undo' && method === 'POST') return bulkUndo(req, env, await currentUser(req, env));
  if (path === '/tracks/bulk/batches' && method === 'GET') return listBatches(env, await currentUser(req, env));
  if (path === '/tracks/bulk/artist' && method === 'POST') return bulkArtist(req, env, await currentUser(req, env));
  // where a track has been used before — the fact that sells it
  if (path === '/tracks/uses' && method === 'GET') return listUses(env, url);
  if (path === '/tracks/uses' && method === 'POST') return saveUse(req, env, await currentUser(req, env));
  if (path === '/tracks/orig' && method === 'GET') return listOrigTitles(env);
  if (path === '/tracks/orig' && method === 'POST') return setOrigTitle(req, env, await currentUser(req, env));
  // version stacks: alternate cuts filed under the track they belong to
  if (path === '/stacks' && method === 'GET') return listStacks(env);
  if (path === '/stacks' && method === 'POST') return saveStack(req, env, await currentUser(req, env));
  // search agent: a model reads the brief, the ranking stays ours
  if (path === '/agent' && method === 'POST') return interpretBrief(req, env);
  // Ask, on the dashboard: the model only chooses a skill, every query is ours and
  // every write comes back as a form for the owner to submit himself
  if (path === '/assistant' && method === 'POST') return assistantAsk(req, env, await currentUser(req, env));
  // the job ledger — what was sold, to whom, and on what licence
  if (path === '/jobs' && method === 'GET') return listJobs(env, await currentUser(req, env));
  if (path === '/jobs' && method === 'POST') return saveJob(req, env, await currentUser(req, env));
  if (path === '/jobs/export' && method === 'GET') return exportJobs(env, await currentUser(req, env));
  if (path === '/pricing/classes' && method === 'GET') return getClasses(env, await currentUser(req, env));
  if (path === '/pricing/classes' && method === 'POST') return setClasses(req, env, await currentUser(req, env));
  if (path === '/tracks/cover' && method === 'PUT') return uploadCover(req, env, await currentUser(req, env), url);
  if (path === '/texts' && method === 'GET') return listTexts(env);
  if (path === '/texts' && method === 'POST') return saveText(req, env, await currentUser(req, env));
  if (path === '/notes' && method === 'GET') return listNotes(req, env, await currentUser(req, env), url);
  if (path === '/notes' && method === 'POST') return saveNote(req, env, await currentUser(req, env));
  if (path === '/notes/delete' && method === 'POST') return deleteNote(req, env, await currentUser(req, env));

  // ── client logos: public read, owner-only writes (shared by both sites) ──
  if (path === '/logos' && method === 'GET') return listLogos(env);
  if (path === '/logos' && method === 'POST') return saveLogo(req, env, await currentUser(req, env), ctx);
  if (path === '/logos/reorder' && method === 'POST') return reorderLogos(req, env, await currentUser(req, env));
  if (path === '/logos/delete' && method === 'POST') return deleteLogo(req, env, await currentUser(req, env), ctx);

  // ── self-service profile: edit own details, own downloads/favorites history ──
  if (path === '/profile' && method === 'POST') return updateProfile(req, env, await currentUser(req, env));
  if (path === '/downloads' && method === 'GET') return myDownloads(env, await currentUser(req, env));
  if (path === '/favorites/list' && method === 'GET') return myFavoritesList(env, await currentUser(req, env), url);

  // ── owner-only member management (dashboard) ──
  // ── HYP card payments. The return is an UNAUTHENTICATED browser GET, so it
  //    is verified against HYP's own servers before anything is granted.
  if (path === '/hyp/checkout' && method === 'POST') return startCheckout(req, env, await currentUser(req, env));
  if (path === '/hyp/return' && method === 'GET') return handleReturn(req, env, ctx);
  if (path === '/hyp/stale' && method === 'GET') return listStale(env, await currentUser(req, env));
  if (path === '/hyp/status' && method === 'GET') {
    const u = await currentUser(req, env);
    return (u && u.admin) ? hypStatus(env) : json({ error: 'forbidden' }, 403);
  }

  // ── StreamDAW (software) — sold via HYP on the same terminal, delivered as a
  //    downloadable installer tied to the buyer's Snowstar account. The verified
  //    HYP return for an SD- order is dispatched from handleReturn above.
  // ── Snowstash: scan is gated on sign-in, report is gated on payment ──
  if (path === '/snowstash/artists' && method === 'POST') return stashArtists(req, env);
  if (path === '/snowstash/scan' && method === 'POST') return stashScanStart(req, env, ctx, await currentUser(req, env));
  if (path === '/snowstash/scan' && method === 'GET') return stashScanGet(req, env, await currentUser(req, env));
  if (path === '/snowstash/mine' && method === 'GET') return stashMine(env, await currentUser(req, env));
  if (path === '/snowstash/admin' && method === 'GET') return stashAdmin(env, await currentUser(req, env));
  if (path === '/snowstash/catalog' && method === 'GET') return stashCatalog(env, await currentUser(req, env));
  if (path === '/snowstash/catalog' && method === 'DELETE') return stashCatalogDelete(req, env, await currentUser(req, env));
  if (path === '/snowstash/catalog/manual' && method === 'POST') return stashCatalogManual(req, env, await currentUser(req, env));
  if (path === '/snowstash/catalog/import' && method === 'POST') return stashCatalogImport(req, env, await currentUser(req, env));
  if (path === '/snowstash/catalog/deezer/search' && method === 'POST') return stashDeezerSearch(req, env);
  if (path === '/snowstash/catalog/deezer' && method === 'POST') return stashDeezerImport(req, env, await currentUser(req, env));
  if (path === '/snowstash/scan/catalog' && method === 'POST') return stashCatalogScan(req, env, ctx, await currentUser(req, env));
  if (path === '/snowstash/registrations' && method === 'GET') return stashRegistrations(env, await currentUser(req, env));
  if (path === '/snowstash/registrations' && method === 'POST') return stashRegistrationSet(req, env, await currentUser(req, env));
  if (path === '/snowstash/coupon/check' && method === 'POST') return stashCouponCheck(req, env);
  if (path === '/snowstash/coupon' && method === 'POST') return stashCouponCreate(req, env, await currentUser(req, env));
  if (path === '/snowstash/checkout' && method === 'POST') return stashCheckout(req, env, await currentUser(req, env));

  // StreamDAW through Creem since 2026-11-11 (creem-streamdaw.js): checkout, prices and portal go there when it is on.
  if (path === '/streamdaw/checkout' && method === 'POST') return streamdawCreemOn(env) ? streamdawCreemCheckout(req, env) : streamdawCheckout(req, env);
  if (path === '/streamdaw/download' && method === 'GET') return streamdawDownload(req, env);
  // The free version: the same installer, for anyone (Pro is a key for one Mac).
  if (path === '/streamdaw/download/free' && (method === 'GET' || method === 'HEAD')) return streamdawDownloadFree(req, env);
  if (path === '/streamdaw/mine' && method === 'GET') return myStreamdaw(env, await currentUser(req, env));
  if (path === '/streamdaw/coupon/check' && method === 'POST') return streamdawCreemOn(env) ? streamdawCreemCouponCheck(req, env) : streamdawCouponCheck(req, env);
  /* The buyer's own page at the reseller: cancel, change the card, get an invoice. Only Creem has one;
     under the pre-Creem HYP path there is nothing to open, so say so rather than 404. */
  if (path === '/streamdaw/portal' && method === 'POST') {
    return streamdawCreemOn(env) ? streamdawCreemPortal(req, env)
      : new Response(JSON.stringify({ error: 'no_portal', reason: 'Write to hello@snowstar.company and we will do it by hand.' }),
                     { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  // Pro Monthly (streamdaw-subs.js): the prices the page shows, cancelling (signed in, or by a
  // link sent to the email), resuming, the owner's settling, and the app asking for its renewed key
  // (no cookie and no Origin: its machine id and the renewal code it was given with the first key).
  if (path === '/streamdaw/prices' && method === 'GET') return streamdawCreemOn(env) ? streamdawCreemPrices(env, await streamdawPrices(env)) : streamdawPrices(env);
  if (path === '/streamdaw/subscription/cancel' && method === 'POST') return streamdawSubCancel(req, env, await currentUser(req, env));
  if (path === '/streamdaw/subscription/resume' && method === 'POST') return streamdawSubResume(req, env, await currentUser(req, env));
  if (path === '/streamdaw/subscription/cancel-link' && method === 'POST') return streamdawSubCancelLink(req, env);
  if (path === '/streamdaw/subscription/by-token' && method === 'POST') return streamdawSubByToken(req, env);
  if (path === '/streamdaw/subscription/admin' && method === 'POST') return streamdawSubAdmin(req, env, await currentUser(req, env));
  if (path === '/streamdaw/licence/refresh' && method === 'POST') return streamdawLicenceRefresh(req, env);
  if (path === '/streamdaw/coupon' && method === 'POST') return streamdawCouponCreate(req, env, await currentUser(req, env));
  if (path === '/streamdaw/admin' && method === 'GET') return streamdawAdmin(env, await currentUser(req, env));
  // The owner settles an order charged but not verified (StreamDAW › App › Orders › Reconcile).
  if (path === '/streamdaw/reconcile' && method === 'POST') return streamdawReconcile(req, env, await currentUser(req, env));
  if (path === '/streamdaw/release' && method === 'POST') return streamdawRelease(req, env, await currentUser(req, env));
  // Licence keys: the buyer sends the machine id their plug-in shows, the owner
  // mints it on their own Mac and pastes it back here.
  if (path === '/streamdaw/activate' && method === 'POST') return streamdawActivate(req, env, await currentUser(req, env));
  if (path === '/streamdaw/activations' && method === 'GET') return streamdawActivationStatus(env, await currentUser(req, env));
  if (path === '/streamdaw/activation/issue' && method === 'POST') return streamdawActivationIssue(req, env, await currentUser(req, env));
  if (path === '/streamdaw/deactivate' && method === 'POST') return streamdawDeactivate(req, env, await currentUser(req, env));
  // The minter on the owner's Mac (a bearer token, no session): what to sign, and the signed key.
  if (path === '/streamdaw/minter/pending' && method === 'GET') return streamdawMinterPending(req, env);
  if (path === '/streamdaw/minter/issue' && method === 'POST') return streamdawMinterIssue(req, env);
  // Bug reports: open to anyone, because the useful ones arrive the moment
  // something breaks and a sign-in wall loses them.
  if (path === '/streamdaw/report' && (method === 'POST' || method === 'OPTIONS')) return streamdawReport(req, env);
  if (path === '/streamdaw/reports') return streamdawReports(req, env, await currentUser(req, env));
  if (path === '/streamdaw/presence-token' && (method === 'POST' || method === 'OPTIONS')) return streamdawPresenceToken(req, env);
  // Stream health: every relay posts a heartbeat while on air and a usage line per sitting;
  // the owner reads them under StreamDAW › App › health.
  if (path === '/streamdaw/telemetry' && method === 'POST') return streamdawTelemetry(req, env);
  if (path === '/streamdaw/usage' && method === 'POST') return streamdawUsage(req, env);
  if (path === '/streamdaw/health' && method === 'GET') return streamdawHealth(req, env, await currentUser(req, env));
  if (path === '/streamdaw/health/stream' && method === 'GET') return streamdawHealthStream(req, env, await currentUser(req, env), url);
  // Live links (snowstar.company/live/<id>): a relay says where its Mac is now; the waiting page asks.
  if (path === '/streamdaw/live/register' && method === 'POST') return streamdawLiveRegister(req, env);
  // TURN for a customer's Mac: credentials of its own, from Ori's Cloudflare keys held here (streamdaw.js).
  if (path === '/streamdaw/turn' && method === 'POST') return streamdawTurn(req, env);
  // Remote updates (streamdaw-updates.js): every app asks at launch and daily (a GET: versions and a
  // random install id); the signed relay + pages bundles; the dashboard's Updates tab.
  if (path === '/streamdaw/update' && method === 'GET') return streamdawUpdateCheck(req, env, url);
  // A Mac tied to its account (streamdaw-macs.js, 2026-10-15): the connect page, and the app's relay asking.
  if (path === '/streamdaw/macs/link' && method === 'POST') return streamdawMacLink(req, env);
  if (path === '/streamdaw/macs/status' && method === 'POST') return streamdawMacStatus(req, env);
  const bundleFile = path.match(/^\/streamdaw\/bundles\/([0-9.]{14})\.tgz$/);
  if (bundleFile && (method === 'GET' || method === 'HEAD')) return streamdawBundleFile(req, env, bundleFile[1]);
  if (path === '/streamdaw/updates/admin' && (method === 'GET' || method === 'POST')) return streamdawUpdatesAdmin(req, env, await currentUser(req, env));
  const liveId = path.match(/^\/streamdaw\/live\/([a-z0-9]{1,32})$/);
  if (liveId && method === 'GET') return streamdawLiveStatus(req, env, liveId[1]);

  // ── Audioctor (audioctor.js, audioctor-subs.js): StreamDAW's routes, its own product and tables.
  // Its installers are registered through /streamdaw/release with asset 'audioctor-macos'.
  if (path === '/audioctor/prices' && method === 'GET') return audioctorPrices(env);
  if (path === '/audioctor/checkout' && method === 'POST') return audioctorCheckout(req, env);
  if (path === '/audioctor/coupon/check' && method === 'POST') return audioctorCouponCheck(req, env);
  if (path === '/audioctor/coupon' && method === 'POST') return audioctorCouponCreate(req, env, await currentUser(req, env));
  if (path === '/audioctor/download' && method === 'GET') return audioctorDownload(req, env);
  // The Free plan: the same installer, for anyone signed in (a plan's key lifts its limits).
  if (path === '/audioctor/download/free' && (method === 'GET' || method === 'HEAD')) return audioctorDownloadFree(req, env);
  if (path === '/audioctor/latest' && method === 'GET') return audioctorLatest(req, env);
  // The models the app fetches on its first run (public, immutable, Range): audioctor/models/<set>/<path>.p<i> in APPS.
  if (path.startsWith('/audioctor/models/') && (method === 'GET' || method === 'HEAD')) return audioctorModel(req, env, path.slice('/audioctor/models/'.length));
  if (path === '/audioctor/mine' && method === 'GET') return myAudioctor(env, await currentUser(req, env));
  if (path === '/audioctor/activate' && method === 'POST') return audioctorActivate(req, env, await currentUser(req, env));
  if (path === '/audioctor/activations' && method === 'GET') return audioctorActivationStatus(env, await currentUser(req, env));
  if (path === '/audioctor/activation/issue' && method === 'POST') return audioctorActivationIssue(req, env, await currentUser(req, env));
  if (path === '/audioctor/deactivate' && method === 'POST') return audioctorDeactivate(req, env, await currentUser(req, env));
  if (path === '/audioctor/subscription/cancel' && method === 'POST') return audioctorSubCancel(req, env, await currentUser(req, env));
  if (path === '/audioctor/subscription/resume' && method === 'POST') return audioctorSubResume(req, env, await currentUser(req, env));
  if (path === '/audioctor/subscription/cancel-link' && method === 'POST') return audioctorSubCancelLink(req, env);
  if (path === '/audioctor/subscription/by-token' && method === 'POST') return audioctorSubByToken(req, env);
  if (path === '/audioctor/subscription/admin' && method === 'POST') return audioctorSubAdmin(req, env, await currentUser(req, env));
  // The app asking for next month's key (no cookie, no Origin: its machine id and renewal code).
  if (path === '/audioctor/licence/refresh' && method === 'POST') return audioctorLicenceRefresh(req, env);
  if (path === '/audioctor/connect/start' && method === 'POST') return audioctorConnectStart(req, env);
  if (path === '/audioctor/connect/info' && method === 'POST') return audioctorConnectInfo(req, env);
  if (path === '/audioctor/connect/approve' && method === 'POST') return audioctorConnectApprove(req, env);
  if (path === '/audioctor/connect/poll' && method === 'POST') return audioctorConnectPoll(req, env);
  if (path === '/appstore/notifications' && method === 'POST') return appstoreNotification(req, env);
  if (path === '/audioctor/report' && (method === 'POST' || method === 'OPTIONS')) return audioctorReport(req, env);
  if (path === '/audioctor/reports') return audioctorReports(req, env, await currentUser(req, env));
  if (path === '/ops/ledger' && method === 'GET') return opsLedger(req, env, await currentUser(req, env));
  if (path === '/ops/notes' && (method === 'GET' || method === 'POST')) return opsNotes(req, env, await currentUser(req, env));
  if (path === '/audioctor/admin' && method === 'GET') return audioctorAdmin(env, await currentUser(req, env));
  // Every app's daily counts (no cookie, no Origin: CSRF-exempt, rate-limited), what the dashboard draws of them, and
  // a plan given to an email from the dashboard (audioctor-usage.js)
  if (path === '/audioctor/usage' && method === 'POST') return audioctorUsage(req, env, ctx);
  if (path === '/audioctor/usage/admin' && method === 'GET') return audioctorUsageAdmin(req, env, await currentUser(req, env));
  // tests (A/B): the apps ask and tell, the dashboard reads and decides (audioctor-ab.js). The apps send no Origin.
  if (path === '/audioctor/ab' && method === 'POST') return audioctorAb(req, env);
  if (path === '/audioctor/ab/admin' && method === 'GET') return audioctorAbAdmin(req, env, await currentUser(req, env));
  if (path === '/audioctor/ab/test' && method === 'POST') return audioctorAbTest(req, env, await currentUser(req, env));
  if (path === '/audioctor/gift' && method === 'GET') return audioctorGifts(env, await currentUser(req, env));
  if (path === '/audioctor/gift' && method === 'POST') return audioctorGift(req, env, await currentUser(req, env));
  if (path === '/audioctor/gift/end' && method === 'POST') return audioctorGiftEnd(req, env, await currentUser(req, env));
  // a gift link: made in the dashboard (admin), taken on the site's own page by a signed-in account (audioctor-gift.js)
  if (path === '/audioctor/gift/code' && method === 'POST') return giftCodeCreate(req, env, await currentUser(req, env));
  if (path === '/audioctor/gift/code/end' && method === 'POST') return giftCodeEnd(req, env, await currentUser(req, env));
  if (path === '/audioctor/gift/codes' && method === 'GET') return giftCodes(env, await currentUser(req, env));
  if (path === '/audioctor/gift/look' && method === 'POST') return giftLook(req, env);
  if (path === '/audioctor/gift/take' && method === 'POST') return giftTake(req, env);
  if (path === '/audioctor/reconcile' && method === 'POST') return audioctorReconcile(req, env, await currentUser(req, env));
  // Creem's server, signed (creem-signature, HMAC of the body with the webhook secret): no cookie, no Origin.
  if (path === '/creem/webhook' && method === 'POST') return creemWebhook(req, env);
  if (path === '/creem/setup' && method === 'POST') return creemSetup(req, env, await currentUser(req, env));
  if (path === '/audioctor/portal' && method === 'POST') {
    return audioctorCreemOn(env) ? audioctorCreemPortal(req, env)
      : new Response(JSON.stringify({ error: 'no_portal', reason: 'Write to hello@snowstar.company and we will do it by hand.' }),
                     { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }

  // ── licensing: request in, owner grants, member downloads the master ──
  if (path === '/licence/request' && method === 'POST') return createRequest(req, env, await currentUser(req, env));
  /* Their own inbox. Every message we have sent them, by department. */
  if (path === '/messages/mine' && method === 'GET') return myMessages(env, await currentUser(req, env));
  if (path === '/messages/read' && method === 'POST') return markMessageRead(req, env, await currentUser(req, env));
  if (path === '/licence/mine' && method === 'GET') return myLicences(env, await currentUser(req, env));
  if (path === '/licence/certificate' && method === 'GET') return certificate(req, env, await currentUser(req, env));
  // Public and unauthenticated on purpose: someone whose video just got claimed,
  // or a co-owner who has found their song in a catalogue they never agreed to,
  // is exactly the person without an account.
  if (path === '/contact' && method === 'POST') return submitContact(req, env);
  if (path === '/messages' && method === 'GET') return listMessages(env, await currentUser(req, env), url);
  if (path === '/messages/status' && method === 'POST') return setMessageStatus(req, env, await currentUser(req, env));
  if (path === '/licence/queue' && method === 'GET') return listQueue(env, await currentUser(req, env), url);
  if (path === '/licence/payment' && method === 'POST') return recordPayment(req, env, await currentUser(req, env));
  if (path === '/licence/grant' && method === 'POST') return grantFromDashboard(req, env, await currentUser(req, env));
  if (path === '/licence/revoke' && method === 'POST') return revokeLicence(req, env, await currentUser(req, env));
  if (path === '/licence/decline' && method === 'POST') return declineRequest(req, env, await currentUser(req, env));

  if (path === '/members/detail' && method === 'GET') return memberDetail(env, await currentUser(req, env), url);
  if (path === '/members/update' && method === 'POST') return updateMember(req, env, await currentUser(req, env));
  if (path === '/members/delete' && method === 'POST') return deleteMember(req, env, await currentUser(req, env));

  // ── who am I ──
  if (path === '/me' && method === 'GET') {
    const u = await currentUser(req, env);
    if (!u) return json({ user: null, favorites: [] });
    const prod = product(url.searchParams.get('product'));
    return json({ user: publicUser(u), favorites: await favoritesFor(env, u.id, prod) });
  }

  // ── signup ──
  if (path === '/signup' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim().slice(0, 80) || null;
    const newsletter = body.newsletter ? 1 : 0;
    const prod = product(body.product);
    const source = String(body.source || prod).slice(0, 30);
    /* The page's product says WHERE they signed up; intent says what they came
       to do. Both are needed: artists.html and mutra.html are both 'mutra', and
       one is somebody selling us music while the other is somebody buying it. */
    const INTENTS = new Set(['license', 'sell', 'claim', 'app', 'scan']);
    const intent = INTENTS.has(String(body.intent)) ? String(body.intent) : null;
    const page = String(body.page || '').slice(0, 120) || null;

    if (!validEmail(email)) return json({ error: 'invalid_email' }, 400);
    if (password.length < 8) return json({ error: 'weak_password' }, 400);
    if (password.length > 200) return json({ error: 'invalid' }, 400);

    if (!(await throttle(env, `signup:${ip}`))) return json({ error: 'rate_limited' }, 429);

    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first();
    if (exists) return json({ error: 'email_taken' }, 409);

    const salt = randB64(16);
    const hash = await pbkdf2(password, salt, PBKDF2_ITERS, env);
    const id = crypto.randomUUID();
    const t = now();
    await env.DB.prepare(
      `INSERT INTO users (id, email, name, pw_hash, pw_salt, pw_iters, newsletter, signup_source, signup_intent, signup_page, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(id, email, name, hash, salt, PBKDF2_ITERS, newsletter, source, intent, page, t, t).run();

    const token = randB64(32);
    const maxAge = SESSION_DAYS * 86400;
    await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await sha256b64(token), id, t, t + maxAge).run();

    // link waiting collaborator credits; NOT verified — a password signup
    // must never claim a managed-artist profile just by typing its email
    ctx.waitUntil(linkOnSignIn(env, id, email, false));
    /* Welcome them to the door they came in through. After the session, in the
       background, and swallowed on failure: a signup must never fail because
       an email did. */
    ctx.waitUntil((async () => {
      try {
        const w = welcomeEmail({ name, product: source });
        await sendMail(env, { to: email, subject: w.subject, text: w.text, html: w.html });
      } catch { /* deliberately silent */ }
      /* And tell the owner. The welcome mail goes to THEM; without this line
         nobody on our side learns that a person arrived until they email. */
      try {
        const { notifyOwner } = await import('./shared/analytics.js');
        await notifyOwner(env, 'signup', `New sign-up: ${name || email}`,
          `${name || '(no name)'} <${email}> just created an account.\n\n`
          + `Came in through: ${source || 'unknown'}\nMethod: email and password\n\n`
          + `They are not verified and have uploaded nothing yet. If music arrives you\n`
          + `will get a separate note.\n\nMembers: https://snowstar.company/dashboard.html#members`);
      } catch { /* a notification must never break a signup */ }
    })());

    return authed({ user: publicUser({ email, name, newsletter, pw_hash: hash, signup_source: source }), favorites: [] },
      201, sessionCookie(token, maxAge));
  }

  // ── login ──
  if (path === '/login' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!validEmail(email) || !password) return json({ error: 'invalid_credentials' }, 401);

    const key = `login:${ip}:${email}`;
    if (!(await throttle(env, key))) return json({ error: 'rate_limited' }, 429);

    const u = await env.DB.prepare(
      `SELECT id, email, name, newsletter, admin, avatar, pw_hash, pw_salt, pw_iters,
              first_name, last_name, country, phone, role, company, signup_source
         FROM users WHERE email = ?`
    ).bind(email).first();

    // Always run a derivation so response time doesn't reveal whether the email
    // exists — or whether it's a social-only account with no password set.
    const hasPw = !!(u && u.pw_hash && u.pw_salt);
    const salt = hasPw ? u.pw_salt : randB64(16);
    const iters = hasPw ? u.pw_iters : PBKDF2_ITERS;
    const candidate = await pbkdf2(password, salt, iters, env);
    if (!hasPw || !safeEqual(candidate, u.pw_hash)) return json({ error: 'invalid_credentials' }, 401);

    await clearThrottle(env, key);
    const t = now();
    const token = randB64(32);
    const maxAge = SESSION_DAYS * 86400;
    await env.DB.batch([
      env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
        .bind(await sha256b64(token), u.id, t, t + maxAge),
      env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(t, u.id),
      env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(t),
    ]);
    // idempotent: credits listed since the last visit get linked on every login
    ctx.waitUntil(linkOnSignIn(env, u.id, u.email, false));

    return authed(
      { user: publicUser(u), favorites: await favoritesFor(env, u.id, product(body.product)) },
      200, sessionCookie(token, maxAge)
    );
  }

  // ── logout ──
  if (path === '/logout' && method === 'POST') {
    for (const token of readCookies(req, 'ss_session')) {
      if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
        .bind(await sha256b64(token)).run();
    }
    // clear both cookie variants — the Domain= one and any legacy host-only one
    return authed({ ok: true }, 200, sessionCookie('', 0));
  }

  // ── delete my own account (2026-12-14, App Review 5.1.1(v)): everywhere, then signed out ──
  if (path === '/account/delete' && method === 'POST') {
    const r = await deleteSelf(req, env, await currentUser(req, env));
    if (r.status !== 200) return r;
    return authed(await r.json(), 200, sessionCookie('', 0));
  }

  // ── forgot password: issue a single-use link ──
  if (path === '/reset/request' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    // The answer is identical either way — this endpoint must never reveal
    // whether an address has an account.
    if (!validEmail(email)) return json({ ok: true });
    if (!(await throttle(env, `reset:${ip}`))) return json({ error: 'rate_limited' }, 429);

    const u = await env.DB.prepare('SELECT id, email FROM users WHERE email = ?').bind(email).first();
    if (!u) return json({ ok: true });

    const token = randToken(32);
    const t = now();
    await env.DB.prepare(
      'INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
    ).bind(await sha256b64(token), u.id, t, t + RESET_MINUTES * 60).run();

    const link = `https://snowstar.company/reset.html?t=${token}`;
    ctx.waitUntil((async () => {
      try {
        await sendMail(env, { to: u.email, ...resetEmail(link, RESET_MINUTES) });
      } catch (e) {
        console.error('reset mail failed', e && e.stack ? e.stack : String(e));
      }
    })());
    return json({ ok: true });
  }

  // ── is this reset link still good? (so the page can say so up front) ──
  if (path === '/reset/check' && method === 'GET') {
    const token = url.searchParams.get('t') || '';
    if (!VALID_TOKEN.test(token)) return json({ valid: false });
    const row = await env.DB.prepare(
      'SELECT expires_at, used_at FROM password_resets WHERE token_hash = ?'
    ).bind(await sha256b64(token)).first();
    return json({ valid: !!row && !row.used_at && row.expires_at > now() });
  }

  // ── set the new password ──
  if (path === '/reset/confirm' && method === 'POST') {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || '');
    const password = String(body.password || '');
    if (!VALID_TOKEN.test(token)) return json({ error: 'invalid_token' }, 400);
    if (password.length < 8) return json({ error: 'weak_password' }, 400);
    if (password.length > 200) return json({ error: 'invalid' }, 400);
    if (!(await throttle(env, `resetc:${ip}`))) return json({ error: 'rate_limited' }, 429);

    const t = now();
    const row = await env.DB.prepare(
      `SELECT r.token_hash, r.user_id, r.expires_at, r.used_at,
              u.email, u.name, u.newsletter, u.admin, u.avatar,
              u.first_name, u.last_name, u.country, u.phone, u.role, u.company, u.signup_source
         FROM password_resets r JOIN users u ON u.id = r.user_id
        WHERE r.token_hash = ?`
    ).bind(await sha256b64(token)).first();
    if (!row || row.used_at || row.expires_at <= t) return json({ error: 'invalid_token' }, 400);

    const salt = randB64(16);
    const hash = await pbkdf2(password, salt, PBKDF2_ITERS, env);
    const sessionToken = randB64(32);
    const maxAge = SESSION_DAYS * 86400;

    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iters = ? WHERE id = ?')
        .bind(hash, salt, PBKDF2_ITERS, row.user_id),
      env.DB.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').bind(t, row.token_hash),
      // a reset is how you take an account back, so every other session dies
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id),
      env.DB.prepare('DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL').bind(row.user_id),
      env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
        .bind(await sha256b64(sessionToken), row.user_id, t, t + maxAge),
    ]);
    await clearThrottle(env, `resetc:${ip}`);

    // the batch just wrote a new hash — reflect that without a second read
    row.pw_hash = hash;
    return authed(
      { user: publicUser(row), favorites: await favoritesFor(env, row.user_id, product(body.product)) },
      200, sessionCookie(sessionToken, maxAge)
    );
  }

  // ── favorites (scoped per product, so a second product can't collide) ──
  if (path === '/favorites' && (method === 'POST' || method === 'DELETE')) {
    const u = await currentUser(req, env);
    if (!u) return json({ error: 'unauthorized' }, 401);
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug || '').trim().slice(0, 120);
    if (!/^[a-z0-9-]+$/.test(slug)) return json({ error: 'invalid_slug' }, 400);
    const prod = product(body.product);

    if (method === 'POST') {
      await env.DB.prepare(
        'INSERT OR IGNORE INTO favorites (user_id, product, slug, created_at) VALUES (?, ?, ?, ?)'
      ).bind(u.id, prod, slug, now()).run();
    } else {
      await env.DB.prepare('DELETE FROM favorites WHERE user_id = ? AND product = ? AND slug = ?')
        .bind(u.id, prod, slug).run();
    }
    return json({ favorites: await favoritesFor(env, u.id, prod) });
  }

  // ── merge favorites saved before signing in ──
  if (path === '/favorites/merge' && method === 'POST') {
    const u = await currentUser(req, env);
    if (!u) return json({ error: 'unauthorized' }, 401);
    const body = await req.json().catch(() => ({}));
    const prod = product(body.product);
    const slugs = Array.isArray(body.slugs) ? body.slugs.slice(0, 500) : [];
    const valid = slugs.filter((s) => typeof s === 'string' && /^[a-z0-9-]+$/.test(s));
    if (valid.length) {
      const t = now();
      await env.DB.batch(valid.map((s) =>
        env.DB.prepare('INSERT OR IGNORE INTO favorites (user_id, product, slug, created_at) VALUES (?, ?, ?, ?)')
          .bind(u.id, prod, s, t)
      ));
    }
    return json({ favorites: await favoritesFor(env, u.id, prod) });
  }

  return json({ error: 'not_found' }, 404);
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendDigest(env));
    ctx.waitUntil(cleanupOrphanUploads(env));
    /* Measure storage once a day and close the door if we are out of room.
       It rides here rather than on the upload path because the measurement
       walks three buckets, and doing that per upload would be slow and would
       itself burn the operations the free tier meters. */
    ctx.waitUntil(evaluateStorageGate(env).catch(() => {}));
    /* The notice the licence text has promised since the first sale. */
    ctx.waitUntil(remindExpiring(env).catch(() => {}));
    /* Drains at most the daily cap, and does nothing at all unless
       config.newsletter-sending is 'on'. */
    ctx.waitUntil(drainCampaigns(env).catch(() => {}));
    /* A safety net, not the mechanism: routine mail sends itself the moment it
       is queued. This catches anything queued by a path that had no chance to
       flush — and it never touches the kinds that wait for review. */
    ctx.waitUntil(flushAutoMail(env, 200));
    /* A fortnight of request history answers "was it doing this last week too".
       Past that it is rows nobody reads, and this is the only cadence there is
       to drop them on. */
    ctx.waitUntil(pruneReqLog(env).catch(() => 0));
    /* StreamDAW's health graphs keep a fortnight too; per-stream rows 90 days, usage 24 months. */
    ctx.waitUntil(streamdawTelemetryCleanup(env).catch(() => {}));
    /* StreamDAW live links unseen for half a year. */
    ctx.waitUntil(streamdawLiveCleanup(env).catch(() => {}));
    /* StreamDAW update checks: installs unseen for half a year, crash reports after 90 days. */
    ctx.waitUntil(streamdawUpdatesCleanup(env).catch(() => {}));
    /* What the privacy policy promises to forget, and when (retention.js, 2026-10-14). */
    ctx.waitUntil(privacyCleanup(env).catch(() => {}));
    /* StreamDAW Pro Monthly: every subscription due today is charged (once), retries, ends. */
    ctx.waitUntil(streamdawRenewals(env).catch(() => {}));
    /* StreamDAW keys the Worker signs: anything a failure left waiting (streamdaw.js, mintWaiting). */
    ctx.waitUntil(mintWaiting(env).catch(() => {}));
    /* Audioctor Monthly renewals, and Audioctor keys a failure left waiting (audioctor*.js). */
    ctx.waitUntil(audioctorRenewals(env).catch(() => {}));
    ctx.waitUntil(audioctorMintWaiting(env).catch(() => {}));
    ctx.waitUntil(audioctorCreemRenewalNotices(env).catch(() => {}));
    /* Today's shekel rates, so a dollar price is today's dollar price. */
    ctx.waitUntil(refreshRates(env).catch(() => null));
  },

  async fetch(req, env, ctx) {
    /* The StreamDAW demo's studio rooms (the sale page ↔ the phones that scanned it): the
       WebSocket goes straight to its Durable Object. No request log: one connection is a
       whole visit, and the room keeps nothing about anyone. */
    if (new URL(req.url).pathname === '/api/streamdaw/demo/ws') return streamdawDemoSocket(req, env);
    const t0 = Date.now();
    let res, stack = null;
    try {
      res = await handle(req, env, ctx);
    } catch (err) {
      stack = err && err.stack ? err.stack : String(err);
      /* The console line stays: it is what you see in `wrangler tail` while
         watching a request go wrong live. The row written below is what is
         still there tomorrow, which is the half that never existed. */
      console.error('api error', stack);
      res = json({ error: 'server_error' }, 500);
    }
    /* After the response, never before it. waitUntil keeps the isolate alive
       past the return, so the write costs the visitor nothing — and a health
       log that slowed every request down in order to record how slow requests
       are would mostly be measuring itself.

       Wrapped, because this is the one piece of the request path whose failure
       must not be able to take a request with it. recordRequest swallows its
       own errors; this catches everything before it, down to `res` somehow not
       being a Response. */
    /* A StreamDAW relay posts a heartbeat every 30 s while it is on air. Those land in
       their own tables already; a req_log row for each would double the writes and bury
       every route that matters under one machine's clock. Failures are still logged. */
    // (Audioctor's /audioctor/ab the same: a req_log row is five written rows, more than what the app came to tell.)
    const heartbeat = /^\/(api\/)?(streamdaw\/(telemetry|usage)|audioctor\/ab)$/.test(new URL(req.url).pathname) && res && res.status < 400;
    if (!heartbeat) try {
      ctx.waitUntil(recordRequest(env, {
        url: new URL(req.url),
        method: req.method,
        status: (res && typeof res.status === 'number') ? res.status : 0,
        ms: Date.now() - t0,
        // Whatever the matched route already resolved. Never a second lookup:
        // peekUser reads the WeakMap currentUser fills and never queries.
        userId: (peekUser(req) || {}).id ?? null,
        ray: req.headers.get('cf-ray'),
        /* For a refused request the Origin IS the diagnosis: the guard turns
           one away for no other reason, and without it the log says 403 and
           stops. Not personal data — it is a scheme and a host. */
        detail: stack || ((res && (res.status === 403 || res.status === 401))
          ? 'origin=' + (req.headers.get('origin') || '(none)')
            + ' ref=' + String(req.headers.get('referer') || '(none)').slice(0, 90)
          : null),
      }));
    } catch { /* the log is the expendable half of this pair */ }
    return res;
  },
};
