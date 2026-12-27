// Every game in the arcade. All games live on this site, so the arcade can read the saves they leave
// in localStorage. `stars` turns a save into 0 to 30 stars. See README.md to add a game.
const MAX = 30;
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const json = k => { try { return JSON.parse(read(k)) || {}; } catch { return {}; } };
const GAMES = [
  { id: 'boot', name: 'Boot Brawl', url: '/boot-brawl/', art: 'bootbrawl.jpg', tag: 'Soccer',
    about: '3D party soccer with rockets, slide tackles and no referee.',
    how: 'Phone, tablet, keyboard and mouse, or controller',
    earn: 'Win at 3v3, 4v4 and 5v5: 2 stars on Easy, 3 on Normal and 5 on Hard, once each.',
    stars() { const w = json('lga-boot'); let n = 0; for (const s of [0, 1, 2]) [2, 3, 5].forEach((v, l) => { if (w[s + '-' + l]) n += v; }); return n; } },
  { id: 'sprout', name: 'Sprout and Jared Ultra', url: '/sprout-and-jared-ultra/', art: 'sprout.jpg', tag: 'Adventure',
    about: "Cross six lands, copy critters' powers and beat a boss in each one.",
    how: 'Tablet or keyboard',
    earn: '5 stars for each land. The last 5 are for finishing all six in one run.',
    stars() { return (Math.min(6, Math.max(1, +read('sprout-unlocked') || 1)) - 1) * 5 + (+read('sprout-best-6lands') > 0 ? 5 : 0); } },
  { id: 'front', name: 'Frontline Command', url: '/frontline-command/', art: 'frontline.jpg', tag: 'Strategy',
    about: 'Drop papercraft armies onto the field and flatten the enemy HQ.',
    how: 'Phone, tablet or computer',
    earn: '1 arcade star for every 3 stars you win in the campaign.',
    stars() { const c = json('flc2').camp || {}; let n = 0; for (let i = 0; i < 32; i++) n += Math.min(3, +c[i] || 0); return Math.floor(n / 3); } },
  { id: 'clob', name: 'Clobberball', url: '/clobberball/', art: 'clobberball.jpg', tag: 'Soccer',
    about: '5-a-side pixel soccer with no whistles. Play the computer or a friend.',
    how: 'Tablet or computer, 1 or 2 players',
    earn: 'Beat the computer at each difficulty for 4, 6 and 8 stars. Reach the Clobber Cup final for 4, win it for 8.',
    stars() { const w = json('lga-clob'); return (w.d0 ? 4 : 0) + (w.d1 ? 6 : 0) + (w.d2 ? 8 : 0) + (w.final ? 4 : 0) + (w.cup ? 8 : 0); } },
  { id: 'team', name: "Team Oliver's Classroom Adventure", url: '/team-olivers-classroom-adventure/', art: 'classroom.jpg', tag: 'Learning',
    about: 'Grab the gold stars, ace the pop quizzes and escape Coach Tally.',
    how: 'Tablet or keyboard',
    earn: '3 stars for each of the ten levels you escape.',
    stars() { const s = json('ctpq-scores'); const last = Array.isArray(s) && s.some(e => e && e.l === 10 && e.w); return (Math.min(10, Math.max(1, +read('ctpq-unlocked') || 1)) - 1) * 3 + (last ? 3 : 0); } },
  { id: 'cheese', name: 'Cheese Moon Rocket', url: '/cheese-moon-rocket/', art: 'cheese.jpg', tag: 'Learning',
    about: 'Help the mice build a rocket with counting, letters, shapes and math.',
    how: 'Tablet or computer, kindergarten to 2nd grade',
    earn: '1 star for each of the 8 activities in every grade, and 2 more for finishing a grade.',
    stars() {
      let n = 0;
      for (const g of ['', '1', '2']) {
        const a = json('cheeseRocket' + g), z = json('cheeseRocket' + g + 'Zone');
        const done = ['count', 'letter', 'shape', 'add'].filter(k => a[k] > 0).length + ['fly', 'match', 'build', 'dots'].filter(k => z[k] > 0).length;
        n += done + (done === 8 ? 2 : 0);
      }
      return n;
    } },
  { id: "derby", name: "Wacky Derby", url: "/wacky-derby/", art: "derby.jpg", tag: "Racing",
    about: "Back a silly racer with pretend coins. A new race starts every 45 seconds.",
    how: "Phone, tablet or computer",
    earn: "5 stars each for having 1,500, 2,000, 3,000, 5,000, 10,000 and 25,000 coins when you come back here.",
    stars() { const c = +json('wacky-derby-1').bal || 0; return [1500, 2000, 3000, 5000, 10000, 25000].filter(x => c >= x).length * 5; } },
];
