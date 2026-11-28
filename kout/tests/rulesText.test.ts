import { describe, expect, it } from 'vitest';
import { RULES, buildRules } from '../src/engine';
import { describeBurnedJoker, describeJokerLead, describeJokerPlay, describePowerOrder, presetDescription } from '../src/ui/rulesText';

describe('UI rule text is generated from rules.config.ts', () => {
  it('the real game: never lead a joker, the power order and the burned joker come from the config', () => {
    expect(describeJokerLead(RULES.jokers, RULES)).toBe('ما يجوز تبدأ أكلة بجوكر أبداً');
    for (const p of ['default', 'strict', 'stricter', 'relaxed'] as const) expect(presetDescription(p, RULES)).toBe('ما يجوز تبدأ أكلة بجوكر أبداً');
    expect(describePowerOrder(RULES)).toBe('القوة: الجوكر الأحمر › الجوكر الأسود › إكَه الحكم › باقي الحكم › باقي النقوش.');
    const play = describeJokerPlay(RULES.jokers).join(' ');
    expect(play).toContain('الجوكر المحترق 🔥');
    expect(play).toContain('ينلعب بس على أكلة بداها غيرك');
    expect(play).toContain('ينلعب ملغي');
    // no burn sentence when the rule is switched off
    expect(describeBurnedJoker(buildRules('default', { jokers: { burnBigJokerBeforeSmall: false } }).jokers)).toBeNull();
    // the power line follows the config
    const old = buildRules('default', { trumpPowerOrder: ['XR', 14, 'XB', 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] });
    expect(describePowerOrder(old)).toBe('القوة: الجوكر الأحمر › إكَه الحكم › الجوكر الأسود › باقي الحكم › باقي النقوش.');
  });

  it('describes each preset from its config (option jokerLeadAllowed = true)', () => {
    const R = { ...RULES, jokerPresets: Object.fromEntries(Object.entries(RULES.jokerPresets).map(([k, j]) => [k, { ...j, jokerLeadAllowed: true }])) as typeof RULES.jokerPresets };
    const on = (_p: string) => R;
    expect(presetDescription('default', on('default'))).toBe('لارنس: أي جوكر · ٨: الأحمر فقط · أو بعد نزول إكَه وشايب وبنت وولد الحكم');
    expect(presetDescription('strict', on('strict'))).toBe('لارنس: أي جوكر · ٨: الأحمر فقط');
    expect(presetDescription('stricter', on('stricter'))).toContain('كل أوراق الحكم');
    expect(presetDescription('relaxed', on('relaxed'))).toContain('ما عنده إكَه الحكم يجوز أي وقت');
  });

  it('follows edits to the config', () => {
    const r = buildRules('default', { jokers: { jokerLeadAllowed: true, leadAllowedByBid: { 7: { red: false, black: true } }, leadUnlockedWhenTrumpsPlayed: ['A', 'K'] } });
    expect(describeJokerLead(r.jokers, r)).toBe('٧: الأسود فقط · أو بعد نزول إكَه وشايب الحكم');
    const base = buildRules('default', { jokers: { jokerLeadAllowed: true } });
    const off = buildRules('default', { jokers: { jokerLeadAllowed: true, ledJokerCountsAsTrump: false, illegalForcedLead: 'asTrump', canPlayWhileHoldingLedSuit: false } });
    const on = describeJokerPlay(base.jokers).slice(1); // [0] is the burned-joker sentence (unchanged)
    const changed = describeJokerPlay(off.jokers).slice(1);
    on.forEach((t, i) => expect(changed[i]).not.toBe(t));
  });
});

describe('bidding panel and settings', () => {
  it('the bid panel shows 6–9 normally and adds Malzoom 5 only when forced', async () => {
    const { bidButtons } = await import('../src/ui/panels');
    expect(bidButtons(RULES, false)).toEqual([6, 7, 8, 9]);
    expect(bidButtons(RULES, true)).toEqual([5, 6, 7, 8, 9]);
  });
  it('Hard is the default bot difficulty', async () => {
    const { DEFAULT_SETTINGS, DIFFICULTY_LABELS } = await import('../src/ui/settings');
    expect(DEFAULT_SETTINGS.difficulty).toBe('hard');
    expect(Object.keys(DIFFICULTY_LABELS)).toEqual(['easy', 'medium', 'hard']);
  });
});

describe('rules text for the first lead and the Bo 4 deck', () => {
  it('describes the first lead from rules.firstLead', async () => {
    const { describeFirstLead } = await import('../src/ui/rulesText');
    expect(describeFirstLead(RULES)).toContain('على يمينه يبدأ أول ورقة');
    expect(describeFirstLead(buildRules('default', { firstLead: 'bidder' }))).toContain('ويبدأ أول ورقة');
  });
  it('lists the removed Bo 4 sixes from rules.bo4Removed6s', async () => {
    const { describeRemovedCards } = await import('../src/ui/rulesText');
    expect(describeRemovedCards(RULES, 'bo4')).toBe('٦ ديمن و٦ كلفس');
    expect(describeRemovedCards(buildRules('default', { bo4Removed6s: ['6D'] }), 'bo4')).toBe('٦ ديمن');
  });
});

describe('rules text for reneging and catching', () => {
  it('is generated from rules.renege', async () => {
    const { describeRenege } = await import('../src/ui/rulesText');
    const t = describeRenege(RULES).join(' ');
    expect(t).toContain('لآخر ورقة');
    expect(t).toContain('٢ أضعاف الطلب');
    expect(t).toContain('صعب ١٠٠٪، متوسط ٦٠٪، سهل ٢٥٪');
    const off = describeRenege(buildRules('default', { renege: { ...RULES.renege, allowRenege: false } })).join(' ');
    expect(off).toContain('تمنع القطع');
  });
  it('catch messages name the reneger, the trick and the points', async () => {
    const { catchMessage } = await import('../src/ui/panels');
    const { createGame } = await import('../src/engine');
    const g = createGame(RULES, 'bo4', 1);
    expect(catchMessage(g, { catcher: 0, accused: 1, trick: 2, success: true, suit: 'H' }, [12, 0])).toBe('أنت كاشفت خليفة في الأكلة ٣ (ما لحق هاس): +١٢ لنا');
    expect(catchMessage(g, { catcher: 0, accused: 1, trick: 2, success: false, suit: null })).toContain('مكاشفة غلط');
  });
});

describe('rules text for Larens, Bawn and the joker question', () => {
  it('is generated from the config', async () => {
    const { describeLarens, describeBawn, describeJokerAsk } = await import('../src/ui/rulesText');
    expect(describeLarens(RULES).join(' ')).toContain('يفوز باللعبة كلها فوراً (قيم)');
    expect(describeLarens(RULES).join(' ')).toContain('١٨');
    expect(describeBawn(RULES).join(' ')).toContain('إذا الطلب ٧ ووصل الفريق المزايد ٦ أكلات والخصم ما أخذ ولا أكلة');
    expect(describeBawn(RULES).join(' ')).toContain('٣٦');
    expect(describeJokerAsk(RULES).join(' ')).toContain('مجبور يطلب لارنس');
    expect(describeJokerAsk(RULES).join(' ')).toContain('مجبور يطلب ٨');
    expect(describeBawn(buildRules('default', { bawn: { ...RULES.bawn, bawnOnBid: null } }))).toEqual([]);
    expect(describeJokerAsk(buildRules('default', { jokerAsk: { ...RULES.jokerAsk, allowJokerAsk: false } }))).toEqual([]);
  });
  it('bid 9 is shown as لارنس everywhere (no بوان left)', async () => {
    const { bidLabel } = await import('../src/ui/panels');
    expect(bidLabel(RULES, 9)).toBe('لارنس');
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/ui/panels.tsx', 'src/ui/Screens.tsx', 'src/ui/GameScreen.tsx', 'src/ui/rulesText.ts', 'src/engine/rules.config.ts']) {
      expect(readFileSync(f, 'utf8')).not.toContain('بوان');
    }
  });
});

describe('rules text for the dealer (الخبّاص)', () => {
  it('follows rules.firstDealer and rules.dealerRotation', async () => {
    const { describeDealer } = await import('../src/ui/rulesText');
    const t = describeDealer(RULES).join(' ');
    expect(t).toContain('أصغر ورقة تخبّص');
    expect(t).toContain('مجموع النقاط');
    expect(t).toContain('متأخر أو متعادل يخبّص نفسه مرة ثانية');
    expect(t).toContain('متقدم، التخبيص ينتقل للي على يمينه');
    expect(describeDealer(buildRules('default', { dealerRotation: 'loserKeepsDeal' })).join(' ')).toContain('ما سجّل ولا نقطة');
    const other = describeDealer(buildRules('default', { firstDealer: 'random', dealerRotation: 'alwaysRotate' })).join(' ');
    expect(other).toContain('عشوائياً');
    expect(other).toContain('ينتقل للي على يمين الخبّاص');
  });
});

describe('«أكاشف» (catching) wording', () => {
  it('table messages say who caught whom, in which trick, and the points', async () => {
    const { catchMessage } = await import('../src/ui/panels');
    const { createGame } = await import('../src/engine');
    const g = createGame(RULES, 'bo6', 1);
    const names = ['أنت', 'خليفة', 'محمد', 'حمدان', 'راشد', 'سلطان'];
    expect(catchMessage(g, { catcher: 1, accused: 4, trick: 2, success: true, suit: 'H' }, [0, 14], names)).toBe('خليفة كاشف راشد في الأكلة ٣ (ما لحق هاس): +١٤ لهم');
    expect(catchMessage(g, { catcher: 1, accused: 0, trick: 0, success: true, suit: 'S' }, [0, 12], names)).toBe('خليفة كاشفك في الأكلة ١ (ما لحق سبيت): +١٢ لهم');
    expect(catchMessage(g, { catcher: 3, accused: 2, trick: 4, success: false, suit: null }, undefined, names)).toBe('مكاشفة غلط من حمدان على محمد — ما في شي');
  });
  it('the rules screen explains «أكاشف»', async () => {
    const { describeRenege } = await import('../src/ui/rulesText');
    const t = describeRenege(RULES).join(' ');
    expect(t).toContain('أكاشف:');
    expect(t).toContain('تكاشفه');
    expect(t).not.toMatch(/صيد|صاد|يصيد/);
  });
});
