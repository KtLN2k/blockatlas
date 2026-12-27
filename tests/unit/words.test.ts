import { expect, it } from 'vitest';
import { hasLink, hasRudeWord, textProblem } from '../../server/words';

it.each(['Visit https://evil.example/x', 'www.spam.example', 'cheap-coins.shop now', 'join discord.gg/abc', 'mail me: a.b@example.com', 'my site dot: free (dot) com', 'ｅvil.com'])('finds the link in %j', (t) => { expect(hasLink(t)).toBe(true); });
it.each(['Built in 1.21.3 at 1:1.', 'Great work.The tower is lovely', 'St. Paul’s Cathedral', 'By J. R. Smith, no. 5', 'Saved as park.zip', 'Eiffel Tower... wow!', 'גשר המיתרים. יפה מאוד'])('finds no link in %j', (t) => { expect(hasLink(t)).toBe(false); });
it.each(['fuck this', 'FuCk', 'f.u.c.k', 'sh1t build', 'eres un pendejo', 'сука', 'בן זונה'])('stops %j', (t) => { expect(hasRudeWord(t)).toBe(true); });
it.each(['Scunthorpe', 'Penistone Church', 'Essex and Sussex', 'Cockermouth Castle', 'Assassins gate', 'A classic glass passage', 'The bass in the grass', 'זינוק מהמגדל', 'Shiitake farm', 'Middlesex', 'J. R. R. Tolkien'])('lets %j through', (t) => { expect(hasRudeWord(t)).toBe(false); });
it('says what is wrong in one sentence', () => {
  expect(textProblem('Lovely bridge!')).toBeNull();
  expect(textProblem('see www.x.example')).toBe('Links and addresses are not allowed here.');
});
