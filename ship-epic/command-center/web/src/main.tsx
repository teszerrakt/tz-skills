import { render } from "@solidjs/web";
// oxlint-disable-next-line import/no-unassigned-import -- it only registers global rules
import "./global.css";
import { App } from "./app";

const root = document.querySelector("#app");
if (root !== null) {
  render(() => <App />, root);
}
