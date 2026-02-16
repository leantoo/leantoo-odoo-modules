/** @odoo-module **/
import publicWidget from "@website/js/content/snippets.animation";

export class LeanTooCustomWidget extends publicWidget.Widget {
    static selector = "#wrapwrap";

    async start() {
        await super.start();
    }
}

publicWidget.registry.LeanTooCustomWidget = LeanTooCustomWidget;
