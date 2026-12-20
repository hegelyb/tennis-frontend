// Tiny page-wide events so charts can talk to the story timeline.

export const matchId = (date) => `match-${date}`;

// Scroll to a match's story card and highlight it.
export const jumpToMatch = (date) => window.dispatchEvent(new CustomEvent('tennis:jump', { detail: date }));

// Show only one kind of story ('bence' | 'berec' | 'draw' | 'all') and scroll to the stories.
export const filterStories = (winner) => window.dispatchEvent(new CustomEvent('tennis:filter', { detail: winner }));

// A shareable link to one story.
export const matchLink = (date) => {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('season', date.slice(0, 4));
  url.hash = matchId(date);
  return url.toString();
};
