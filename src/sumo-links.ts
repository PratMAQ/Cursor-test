const SLACK_LINK = /<(https?:\/\/[^>|]+)(?:\|[^>]+)?>/giu;
const PLAIN_LINK = /https?:\/\/[^\s<>]+/giu;
const TRAILING_PUNCTUATION = /[),.;!?]+$/u;

export function isAllowedSumoUrl(
  candidate: string,
  allowedHosts: ReadonlySet<string>,
): boolean {
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" && allowedHosts.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function extractSumoUrls(
  text: string,
  allowedHosts: ReadonlySet<string>,
): string[] {
  const slackLinks = Array.from(text.matchAll(SLACK_LINK), (match) => match[1]);
  const textWithoutSlackLinks = text.replace(SLACK_LINK, " ");
  const candidates = [
    ...slackLinks,
    ...Array.from(textWithoutSlackLinks.matchAll(PLAIN_LINK), (match) => match[0]),
  ];

  return [
    ...new Set(
      candidates
        .filter((value): value is string => Boolean(value))
        .map((value) => value.replace(TRAILING_PUNCTUATION, ""))
        .filter((value) => isAllowedSumoUrl(value, allowedHosts)),
    ),
  ];
}

export function withTimeRange(
  candidate: string,
  startTime: string,
  endTime: string,
): string {
  const url = new URL(candidate);
  url.searchParams.set("startTime", startTime);
  url.searchParams.set("endTime", endTime);

  // Some Sumo UI routes keep their query string inside the hash.
  const questionMark = url.hash.indexOf("?");
  if (questionMark >= 0) {
    const route = url.hash.slice(0, questionMark);
    const hashParams = new URLSearchParams(url.hash.slice(questionMark + 1));
    hashParams.set("startTime", startTime);
    hashParams.set("endTime", endTime);
    url.hash = `${route}?${hashParams.toString()}`;
  }

  return url.toString();
}
