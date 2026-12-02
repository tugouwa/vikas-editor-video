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
_(none yet)_

## Open issues
- 2026-12-02 · 本轮首页正式渲染仍被 site_browser_busy:no_free_browser 挡（连续 3 次触发×10 次重试）；草稿本身完整、h1 已改为带主关键词的「Vikas editor video: templates, VN codes and AI photo prompts that work today」，check_design 已 passes:true。 — why: 下一轮平台浏览器空闲时，用一个非空 SEARCH/REPLACE 无害 edit（如 meta description 末尾追加词）即可补渲染；空 SEARCH/======= 块会被拒，不要再用。 (from run_de6aaa20-40c)
- 2026-12-02 · check_design 平台缺陷：tool_variant 路由的「places tool」判定对 route_compositions 树失效。同形 tool 节点 {"type":"tool","capability":"reference-query"} 在「/」树（root 直属）通过判定，在 4 条变体路由树上判 not placed。已排除：root 直属、row>group 包裹、root>group 包裹、tool 节 — why: 三轮共 9 次 check 的受控变量测试证据；若下一轮仍未修复，应直接 report_blocked 而非重试已排除形状，省下全部检查额度。 (from run_eb683084-b3c)
- 2026-12-02 · 首页首屏正式渲染图未产出：站长 Cloudflare 浏览器在整轮设计期间持续全忙（site_browser_busy:no_free_browser，7 次触发×每轮重试 10 次均无空闲）。首页草稿本身完整且 self_check_draft 静态验证 ok:true；平台浏览器空闲时一次空调用（非空 SEARCH/REPLACE edit）即可补渲染。 — why: 避免下一轮误判为草稿缺陷而重写；也避免重复用空 SEARCH/======= 块（会被拒）。 (from run_7675930a-01e-design)

## Lessons
- 2026-12-02 · check_design 的 route_compositions 工具节点识别疑案排查记录：12 条树齐全、tool 节点为 root 直接子节点（{"type":"tool","capability":"reference-query"}，与 composition_ast 首页节点同形同 id）时，pricing 的 cards/table 面积判定能按 path 键找到树，但 tool_variant/route_states  — why: 已耗 10+ 次检查仍未定位；下一轮不要重复上述已排除的形状，应直接试新形状（tool 节点加 "id" 或 "tool_id" 键、root>group 直包、tool 节点改 type "tool" 并带 capability+source 之外的字段）或用最小复现（只发 route_states 全 6 条 + 4 条变体树）隔离判定路径，实在不行按交接清单第 5 步 report_blocked 附证据。 (from run_eb683084-b3c)
- 2026-12-02 · 本站设计契约的工具绑定上限：capability_bindings 数组只有前 4 项被门禁认作 declared，第 5 项起被静默丢弃且 tool_specs 的 id 不被 route_states 承认——多工具页要复用前 4 个 binding。check_design 的长 changes 会被截断，大数组改动必须拆成单字段小包发送。 — why: 本轮两条教训各耗了多轮排查才定位；下轮直接照做可省 5 次以上检查调用。 (from run_7675930a-01e-design)
