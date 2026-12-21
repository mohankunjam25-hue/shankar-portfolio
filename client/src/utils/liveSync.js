/**
 * Lightweight zero-dependency real-time sync bus.
 * - Uses BroadcastChannel for instant cross-tab updates (Admin tab -> Live Portfolio / Project Brief tabs)
 * - Dispatches window CustomEvent for instant same-tab updates (e.g. Inquiries -> Admin sidebar badge)
 */

const CHANNEL_NAME = 'shankar-portfolio-live-sync';
const EVENT_NAME = 'sk-live-sync';

let channelInstance = null;

const getChannel = () => {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channelInstance) {
    try {
      channelInstance = new BroadcastChannel(CHANNEL_NAME);
    } catch {
      return null;
    }
  }
  return channelInstance;
};

/**
 * Broadcasts a domain change event (`'profile' | 'services' | 'projects' | 'inquiries'`).
 */
export const emitLiveSync = (topic, meta = {}) => {
  if (typeof window === 'undefined') return;
  const payload = { topic, meta, ts: Date.now() };

  // Same-tab listeners
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: payload }));

  // Cross-tab listeners
  const ch = getChannel();
  if (ch) {
    try {
      ch.postMessage(payload);
    } catch {
      // Ignore closed channel errors
    }
  }
};

/**
 * Subscribes to one or more sync topics across both same-tab and other open tabs.
 * Returns an unsubscribe cleanup function.
 */
export const subscribeLiveSync = (topics, handler) => {
  if (typeof window === 'undefined') return () => {};
  const topicSet = new Set(Array.isArray(topics) ? topics : [topics]);

  const handlePayload = (payload) => {
    if (!payload?.topic) return;
    if (topicSet.has('*') || topicSet.has(payload.topic)) {
      handler(payload);
    }
  };

  const onWindowEvent = (e) => handlePayload(e.detail);
  const onBroadcastMessage = (e) => handlePayload(e.data);

  window.addEventListener(EVENT_NAME, onWindowEvent);
  const ch = getChannel();
  if (ch) {
    ch.addEventListener('message', onBroadcastMessage);
  }

  return () => {
    window.removeEventListener(EVENT_NAME, onWindowEvent);
    if (ch) {
      ch.removeEventListener('message', onBroadcastMessage);
    }
  };
};
