# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-02 · Maker chose build: Launch floors on the built pages: (1) every tool route's visible primary action button carries data-jtbd-action (or the expected class) and completes one real b — why: QA run_450e8a69-2e6 blocked on 13 findings; all are unbuilt code against the approved PRD parity rows T1/T4/T5 and done criteria D09/D11/D12/D13/D14 — the dataset lacks the per-entry official links the PRD's own entry schema promises, the j (from run_450e8a69-2e6-infra-qa)
- 2026-12-02 · 核心差异化规则：每张条目卡必须带自己真实的官方直达链接（CapCut template-detail 深链 / VN 模板分享链接，页内二维码编码同一链接）与验证日期徽章；指向官方总览页（capcut.com/templates/、vlognow.me 首页）或第三方竞品站的「伪官方链接」一律不合格；某条目的官方链接无法当场验证就下架该条目，绝不留无链接的「已验证」样式行。 — why: QA run_450e8a69-2e6 实测全部 CapCut 条目 11 条同链到 generic gallery、VN 6 条同链到 vlognow.me 首页、样式行只有日期没有链接——「每周验证」的承诺因无真实链接而不成立，这是本站相对四个竞品的唯一卖点。 (from run_450e8a69-2e6-infra-qa)

## Open issues
- 2026-12-02 · check_design 平台缺陷：tool_variant 路由的「places tool」判定对 route_compositions 树失效。同形 tool 节点 {"type":"tool","capability":"reference-query"} 在「/」树（root 直属）通过判定，在 4 条变体路由树上判 not placed。已排除：root 直属、row>group 包裹、root>group 包裹、tool 节 — why: 三轮共 9 次 check 的受控变量测试证据；若下一轮仍未修复，应直接 report_blocked 而非重试已排除形状，省下全部检查额度。 (from run_eb683084-b3c)

## Lessons
- 2026-12-02 · 本站设计契约的工具绑定上限：capability_bindings 数组只有前 4 项被门禁认作 declared，第 5 项起被静默丢弃且 tool_specs 的 id 不被 route_states 承认——多工具页要复用前 4 个 binding。check_design 的长 changes 会被截断，大数组改动必须拆成单字段小包发送。 — why: 本轮两条教训各耗了多轮排查才定位；下轮直接照做可省 5 次以上检查调用。 (from run_7675930a-01e-design)
