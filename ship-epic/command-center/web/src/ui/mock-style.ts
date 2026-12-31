import { mockColours as c } from "../theme.css";

/** What a mock's classes look like: the `.mock` rules of card-html.ts in the question-marker skill */
export const MOCK_STYLE = `
html,body{margin:0;overflow-y:hidden}
main{display:flow-root;box-sizing:border-box;padding:8px 10px;color:${c.ink};font:13px/1.5 system-ui,sans-serif}
table{border-collapse:collapse;width:100%}
th,td{padding:4px 6px;border-bottom:1px solid ${c.line};text-align:left;vertical-align:top}
th{font-size:11px;font-weight:400;color:${c.muted}}
hr{border:0;border-top:1px solid ${c.line};margin:8px -10px}
.muted{color:${c.muted};font-size:12px}.link{color:${c.on}}.off{opacity:.4}
.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.chip{display:inline-block;border:1px solid ${c.edge};border-radius:99px;padding:2px 9px;margin:2px;font-size:12px;white-space:nowrap}
.chip.on{border-color:${c.on};background:${c.onGround};color:${c.on}}
.check,.radio{display:inline-block;box-sizing:border-box;width:14px;height:14px;border:1px solid ${c.box};border-radius:3px;vertical-align:-2px;margin-right:6px}
.radio{border-radius:50%}.check.on{background:${c.on};border-color:${c.on}}.radio.on{border:4px solid ${c.on}}
.head{background:${c.head};color:${c.onDark};margin:-8px -10px 8px;padding:7px 10px}
.bar{background:${c.ink};color:${c.onDark};margin:8px -10px -8px;padding:7px 10px;font-size:12px}
`;
