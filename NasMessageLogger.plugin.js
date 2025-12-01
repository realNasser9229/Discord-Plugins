/**
 * @name NasMessageLogger
 * @author Nasser9229 🔥
 * @version 6.66
 * @description Full deleted & edited message logger | Built for the trenches ☠️
 * @source https://github.com/yourmom
 * @updateUrl https://raw.githubusercontent.com/yourmom/NasMessageLogger/main/NasMessageLogger.plugin.js
 */

const { WebpackModules, Patcher, Toasts, UI, React, DataStore } = BdApi;
const MessageActions = WebpackModules.getByProps("editMessage", "deleteMessage");
const ContextMenu = WebpackModules.getByProps("MenuItem", "MenuGroup");

let deletedLogs = DataStore.get("NasDeletedLogs") ?? [];
let editedLogs = DataStore.get("NasEditedLogs") ?? [];

const save = () => {
    DataStore.set("NasDeletedLogs", deletedLogs);
    DataStore.set("NasEditedLogs", editedLogs);
};

module.exports = class NasMessageLogger {
    start() {
        Toasts.show("NasMessageLogger just pulled up ☠️", { type: "success" });

        // Deleted messages
        Patcher.instead("NasMessageLogger", MessageActions, "deleteMessage", (_, [channelId, msgId]) => {
            const msg = WebpackModules.getByProps("getMessage", "getRawMessages").getMessage(channelId, msgId);
            if (!msg) return MessageActions.deleteMessage(channelId, msgId);

            deletedLogs.unshift({
                ...msg,
                deletedAt: Date.now(),
                channelId
            });
            if (deletedLogs.length > 5000) deletedLogs.pop();
            save();

            Toasts.show(`[DELETED] \( {msg.author.username}: \){msg.content.substring(0, 50)}${msg.content.length > 50 ? "..." : ""}`, { type: "error" });
            return MessageActions.deleteMessage(channelId, msgId);
        });

        // Edited messages
        Patcher.before("NasMessageLogger", MessageActions, "editMessage", (_, [channelId, msgId, newMsg]) => {
            const old = WebpackModules.getByProps("getMessage", "getRawMessages").getMessage(channelId, msgId);
            if (old && old.content !== newMsg.content && newMsg.content) {
                editedLogs.unshift({
                    messageId: msgId,
                    channelId,
                    author: old.author,
                    oldContent: old.content,
                    newContent: newMsg.content,
                    editedAt: Date.now()
                });
                if (editedLogs.length > 5000) editedLogs.pop();
                save();

                Toasts.show(`[EDITED] ${old.author.username}`, { type: "warning" });
            }
        });

        // Right-click menu
        Patcher.after("NasMessageLogger", WebpackModules.getModule(m => m.default?.displayName === "MessageContextMenu"), "default", (_, __, ret) => {
            if (!ret?.props?.children) return;

            const openLogsItem = React.createElement(ContextMenu.MenuItem, {
                id: "nas-open-logs",
                label: "Open Nas Logs ☠️",
                action: () => this.openLogs()
            });

            ret.props.children.splice(1, 0,
                React.createElement(ContextMenu.MenuSeparator),
                openLogsItem
            );
        });
    }

    openLogs() {
        const format = ts => new Date(ts).toLocaleString();

        const logsHTML = `
            <style>
                .nas-log { margin: 12px 0; padding: 12px; background: #1e1e1e; border-left: 4px solid #ff4d4d; border-radius: 6px; }
                .nas-edit { border-left: 4px solid #ffb800; }
                .nas-header { font-weight: bold; color: #fff; }
                .nas-content { margin: 8px 0; word-break: break-all; }
                .nas-time { color: #888; font-size: 0.8em; }
            </style>
            <h2 style="text-align:center;">NasMessageLogger ☠️</h2>
            <p><strong>Deleted:</strong> \( {deletedLogs.length} | <strong>Edited:</strong> \){editedLogs.length}</p>
            ${deletedLogs.slice(0, 200).map(l => `
                <div class="nas-log">
                    <div class="nas-header">[DELETED] \( {l.author.username}# \){l.author.discriminator}</div>
                    <div class="nas-content">${l.content || "(no text / embed)"}</div>
                    <div class="nas-time">\( {format(l.deletedAt)} • # \){WebpackModules.getByProps("getChannel").getChannel(l.channelId)?.name || "Unknown"}</div>
                </div>
            `).join("")}
            ${editedLogs.slice(0, 200).map(l => `
                <div class="nas-log nas-edit">
                    <div class="nas-header">[EDITED] \( {l.author.username}# \){l.author.discriminator}</div>
                    <div class="nas-content"><s>\( {l.oldContent}</s> → <strong> \){l.newContent}</strong></div>
                    <div class="nas-time">${format(l.editedAt)}</div>
                </div>
            `).join("")}
        `;

        UI.alert("NasMessageLogger ☠️", logsHTML);
    }

    stop() {
        Patcher.unpatchAll("NasMessageLogger");
        Toasts.show("NasMessageLogger off the block 👋", { type: "info" });
    }
}
