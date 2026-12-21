/**
 * Detects genuine contradictions or items that need clarification in a
 * submitted video editing project brief.
 *
 * Rules:
 * - Never auto-corrects the client's submitted data.
 * - Flags only real, clear inconsistencies so the admin and client can confirm
 *   the intended requirements before production begins.
 */

const normalize = (value = '') => String(value || '').trim().toLowerCase();

const checkBriefConsistency = (inquiry = {}) => {
  const flags = [];
  const service = normalize(inquiry.projectType);
  const platforms = Array.isArray(inquiry.platforms)
    ? inquiry.platforms.map((p) => String(p || '').trim()).filter(Boolean)
    : [];
  const platformsLower = platforms.map(normalize);
  const duration = normalize(inquiry.duration);
  const videoCount = normalize(inquiry.videoCount);
  const deadline = normalize(inquiry.deadline);
  const footageStatus = normalize(inquiry.footageStatus);
  const footageUrl = String(inquiry.footageUrl || '').trim();

  const isShortFormService =
    service.includes('reel') || service.includes('short');
  const isLongFormService =
    service.includes('long-form') ||
    service.includes('long form') ||
    (service.includes('youtube video') && !service.includes('short'));

  const hasWide16x9 = platformsLower.some((p) => p.includes('16:9'));
  const hasVertical9x16 = platformsLower.some((p) => p.includes('9:16'));
  const hasMultiFormat = platformsLower.some((p) => p.includes('multiple'));

  // 1. Short-form service paired exclusively with horizontal 16:9 format
  if (isShortFormService && hasWide16x9 && !hasVertical9x16 && !hasMultiFormat) {
    flags.push({
      code: 'SHORT_FORM_HORIZONTAL_FORMAT',
      field: 'platforms',
      message: `${inquiry.projectType} is usually created in a vertical format (9:16), while 16:9 was selected.`,
    });
  }

  // 2. Long-form YouTube service paired exclusively with vertical 9:16 format
  if (isLongFormService && hasVertical9x16 && !hasWide16x9 && !hasMultiFormat) {
    flags.push({
      code: 'LONG_FORM_VERTICAL_FORMAT',
      field: 'platforms',
      message: `${inquiry.projectType} is usually horizontal (16:9), while 9:16 was selected.`,
    });
  }

  // 3. Short-form service with long video duration (5-10 min or 10+ min)
  const isLongDuration =
    duration.includes('5–10') ||
    duration.includes('5-10') ||
    duration.includes('10+');
  if (isShortFormService && isLongDuration) {
    flags.push({
      code: 'SHORT_FORM_LONG_DURATION',
      field: 'duration',
      message: `${inquiry.projectType} normally runs under 60–90 seconds, while a duration of "${inquiry.duration}" was selected.`,
    });
  }

  // 4. Long-form YouTube service with under-60-second duration
  if (isLongFormService && duration.includes('under 60')) {
    flags.push({
      code: 'LONG_FORM_SHORT_DURATION',
      field: 'duration',
      message: `${inquiry.projectType} typically runs longer than one minute, while "${inquiry.duration}" was selected.`,
    });
  }

  // 5. Urgent 24-48 hour turnaround paired with large batch or monthly retainer
  const isUrgent = deadline.includes('urgent') || deadline.includes('24');
  const isLargeBatch =
    videoCount.includes('6–10') ||
    videoCount.includes('6-10') ||
    videoCount.includes('retainer');
  if (isUrgent && isLargeBatch) {
    flags.push({
      code: 'URGENT_LARGE_BATCH',
      field: 'deadline',
      message: `An urgent turnaround ("${inquiry.deadline}") was requested for "${inquiry.videoCount}". Delivery schedule should be confirmed before starting.`,
    });
  }

  // 6. Footage marked ready to share, but no link attached
  if (footageStatus === 'ready to share' && !footageUrl) {
    flags.push({
      code: 'READY_FOOTAGE_MISSING_LINK',
      field: 'footageUrl',
      message: 'Raw footage is marked ready to share, but a footage link has not been provided yet.',
    });
  }

  // 7. Urgent deadline while footage is still not filmed
  if (isUrgent && footageStatus.includes('filming soon')) {
    flags.push({
      code: 'URGENT_WITHOUT_FOOTAGE',
      field: 'footageStatus',
      message: `An urgent turnaround ("${inquiry.deadline}") was selected, though raw footage is still marked as "${inquiry.footageStatus}".`,
    });
  }

  return flags;
};

/**
 * Natural-English phrasing helpers so the brief reads like a real freelancer's document.
 */
const describeFootageStatus = (rawStatus = '') => {
  const s = normalize(rawStatus);
  if (!s) return '';
  if (s === 'ready to share') return 'Raw footage is ready to be shared.';
  if (s === 'filming soon') return 'Footage is planned and will be filmed soon.';
  if (s === 'need stock footage') return 'Project will combine provided assets with stock footage.';
  return String(rawStatus).trim();
};

const describeEditingRequirement = (rawExtra = '') => {
  const e = normalize(rawExtra);
  if (!e) return '';
  if (e.includes('dynamic caption')) return 'Captions and subtitles (styled for readability)';
  if (e.includes('motion text') || e.includes('title')) return 'Animated text, titles, and transitions';
  if (e.includes('color')) return 'Color correction and visual balance';
  if (e.includes('sound design') || e.includes('sfx')) return 'Sound effects and audio polish';
  if (e.includes('music')) return 'Background music selection and beat synchronization';
  if (e.includes('thumbnail')) return 'Thumbnail design';
  return String(rawExtra).trim();
};

module.exports = {
  checkBriefConsistency,
  describeFootageStatus,
  describeEditingRequirement,
};
