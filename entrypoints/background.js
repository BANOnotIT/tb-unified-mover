import { defineBackground } from "#imports";

export default defineBackground(() => {
  browser.commands.onCommand.addListener(async (command, tab) => {
    const messageList = await browser.mailTabs.getSelectedMessages(tab.id);

    if (!messageList || messageList.messages.length === 0) {
      console.log("No messages selected");
      return;
    }
  });
});
