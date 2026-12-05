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
- 2026-12-05 · The entry finder (LibraryGrabber, div.grabber) is embedded only on the home page; the four guide pages (/capcut-templates/, /vn-codes/, /ai-photo-prompts/, /instagram-bios/) hand the reader there with the FinderLink card — why: Platform re-check of ver_e9ecf73d: guides that embed the whole working tool fail article-embeds-instrument, and the grabber's limit/privacy lines pushed guide first screens past the 240-char first-screen-text line; removal fixed both. Home keeps the grabber. (from run_5f4fd188-861)
- 2026-12-04 · Contact form contract: POST /api/_site/contact inserts into shipsite_contact_messages with id "msg_"+16 hex, path, email, subject, message, ip_hash and payload JSON {name,email,message}; columns path/payload come from mi — why: Platform re-check of ver_b9c21527-556 found QA's contact-form message missing from the table 18 s after submit; the old insert lacked path/payload and the owner's inbox tooling reads them. (from run_cb259c3c-fa0)
- 2026-12-04 · Free-first launch state: the site has no /account/ route, no account page/component/content, and no rendered sign-in or checkout control (pricing shows "Pro 365-day archive coming soon" with nothing to buy); sign-in succ — why: The free-first rule (owner-accounts.md/PRD/QA) blocks release while any sign-in entry point exists; run_build_check named it every round until the 2026-12-04 removal. Later runs must not re-add entry points (footer links, AuthButton, google_login CTA branch) u (from run_331a46d1-83e)
- 2026-12-03 · Maker chose build: Every usage number printed anywhere on the site equals a number the page it cites actually displays, or that number is dropped (per the standing rule: official — why: QA run_ff81be20-f2f blocked on exactly one finding, a repeat (fixed by build once, found again): the /capcut-templates/ directory table still prints raw counts (606,487 / 641,118 / 540,042) that the cited CapCut template-detail pages never (from run_ff81be20-f2f-infra-qa)
- 2026-12-02 · Maker chose build: (1) On all five routes (/, /capcut-templates/, /vn-codes/, /ai-photo-prompts/, /instagram-bios/) the shared "Verified entry finder" (div.grabber) primary button — why: QA run_9b7b0d60-22c blocked on 7 findings, all built-page defects: the finder's primary action hangs at data-state "empty" on all five routes (repeat — memory m1rid0), and 6/6 sampled data rows cite source pages that do not show their numbe (from run_9b7b0d60-22c-infra-qa)
- 2026-12-02 · 条目卡上的使用量等数字：只印引用页真实显示的数字；官方模板页不显示该数字就删掉这个数字，绝不能把它和「Checked + 日期」徽章印在一起。 — why: QA 实抽 6/6 数据行的数字在其引用的 CapCut template-detail 页上都不存在（606487/641118/540042 等），触发 content:data-values-not-in-source；「每周验证」的公信力依赖数字与徽章同真，编不出的数字比没数字更伤卖点。 (from run_9b7b0d60-22c-infra-qa)
- 2026-12-02 · Maker chose build: Launch floors on the built pages: (1) every tool route's visible primary action button carries data-jtbd-action (or the expected class) and completes one real b — why: QA run_450e8a69-2e6 blocked on 13 findings; all are unbuilt code against the approved PRD parity rows T1/T4/T5 and done criteria D09/D11/D12/D13/D14 — the dataset lacks the per-entry official links the PRD's own entry schema promises, the j (from run_450e8a69-2e6-infra-qa)
- 2026-12-02 · 核心差异化规则：每张条目卡必须带自己真实的官方直达链接（CapCut template-detail 深链 / VN 模板分享链接，页内二维码编码同一链接）与验证日期徽章；指向官方总览页（capcut.com/templates/、vlognow.me 首页）或第三方竞品站的「伪官方链接」一律不合格；某条目的官方链接无法当场验证就下架该条目，绝不留无链接的「已验证」样式行。 — why: QA run_450e8a69-2e6 实测全部 CapCut 条目 11 条同链到 generic gallery、VN 6 条同链到 vlognow.me 首页、样式行只有日期没有链接——「每周验证」的承诺因无真实链接而不成立，这是本站相对四个竞品的唯一卖点。 (from run_450e8a69-2e6-infra-qa)

## Open issues
- 2026-12-03 · QA keeps finding: content:data-values-not-in-source:6/6 sampled data rows state numbers their cited source page does not show (new trending Slowmo: 606487 not on https://www.capcut.com/template-detail/new-trending-Slowmo — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_ff81be20-f2f-infra-qa)
- 2026-12-02 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_9b7b0d60-22c-infra-qa)
- 2026-12-02 · check_design 平台缺陷：tool_variant 路由的「places tool」判定对 route_compositions 树失效。同形 tool 节点 {"type":"tool","capability":"reference-query"} 在「/」树（root 直属）通过判定，在 4 条变体路由树上判 not placed。已排除：root 直属、row>group 包裹、root>group 包裹、tool 节 — why: 三轮共 9 次 check 的受控变量测试证据；若下一轮仍未修复，应直接 report_blocked 而非重试已排除形状，省下全部检查额度。 (from run_eb683084-b3c)

## Lessons
- 2026-12-03 · The /capcut-templates/ directory-table usage cells (content/capcut-templates.json) and the grabber/API labels (lib/datasets/verified-entries.json usesLabel) are two prints of one fact; scripts/check-usage-values.mjs runs — why: The drift shipped twice and blocked QA both times (run_9b7b0d60-22c, run_ff81be20-f2f): the repaired dataset left the content table with raw integers (606,487…) the cited CapCut pages never display. (from run_261dc5b4-47a)
- 2026-12-02 · 「Verified entry finder」主按钮的硬规则：点击后必须同步把 data-state 翻到 success 或 error 终态并把结果写入 [data-tool-output]——服务端任何响应（含报错）都算终态，停在 empty 即失败。修复它时先查每路由 capability_bindings 只有前 4 项生效的上限（见 m2ulez），把 dataset-query binding 挪进前四，而不是再改同一个点 — why: jtbd-e2e 连续三轮挡在「点击后停在 empty、无输出、无终态」上（m1rid0，run_450e8a69 → run_9b7b0d60）；上一轮补标记和接线的修法已证无效。同站其他服务端控制的点击→响应→终态模式（/api/pro/full-pack 401/402、/api/digest/status）已被 tester 验证可行，可照搬。 (from run_9b7b0d60-22c-infra-qa)
- 2026-12-02 · 本站设计契约的工具绑定上限：capability_bindings 数组只有前 4 项被门禁认作 declared，第 5 项起被静默丢弃且 tool_specs 的 id 不被 route_states 承认——多工具页要复用前 4 个 binding。check_design 的长 changes 会被截断，大数组改动必须拆成单字段小包发送。 — why: 本轮两条教训各耗了多轮排查才定位；下轮直接照做可省 5 次以上检查调用。 (from run_7675930a-01e-design)
