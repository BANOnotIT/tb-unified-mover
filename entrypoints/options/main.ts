import "./style.css";

import Alpine from "@alpinejs/csp";

import { createAccountsStore } from "@/stores/accountsStore";
import { createCommandsStore } from "@/stores/commandsStore";

Alpine.store("extensionCommands", createCommandsStore(Alpine));
Alpine.store("accounts", createAccountsStore(Alpine));

window.Alpine = Alpine;
Alpine.start();

document.title = browser.i18n.getMessage("optionsPage_title");
