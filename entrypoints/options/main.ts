import "./style.css";

import Alpine from "@alpinejs/csp";
import { browserThunderbird } from "@/lib/browserThunderbird";
import { startOptions } from "./app";

document.title = browser.i18n.getMessage("optionsPage_title");
window.Alpine = Alpine;
startOptions(browserThunderbird(), Alpine);
