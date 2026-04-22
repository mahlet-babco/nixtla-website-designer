const FALLBACK_STARS = 16;

export async function getGithubStars() {
  try {
    const res = await fetch(
      "https://img.shields.io/github/stars/nixtla.json",
      { next: { revalidate: 86400 } } // ISR: revalidate once per day
    );

    if (!res.ok) return FALLBACK_STARS;

    const data = await res.json();
    // shields.io returns { message: "16k" } — parse the numeric portion
    const raw = data.message?.replace(/k$/i, "") ?? "";
    const parsed = parseFloat(raw);

    return Number.isFinite(parsed) ? parsed : FALLBACK_STARS;
  } catch {
    return FALLBACK_STARS;
  }
}
