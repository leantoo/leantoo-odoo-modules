(function () {
    console.log("YOLO");

    function _init_labs() {
        console.log("Initializing Leantoo Labs...");
        window.bootstrap = window.bootstrap || {};

        const components = [
            { name: 'Modal', plugin: 'modal' },
            { name: 'Dropdown', plugin: 'dropdown' },
            { name: 'Tooltip', plugin: 'tooltip' },
            { name: 'Popover', plugin: 'popover' },
            { name: 'Collapse', plugin: 'collapse' },
            { name: 'Offcanvas', plugin: 'offcanvas' },
            { name: 'Tab', plugin: 'tab' },
            { name: 'Alert', plugin: 'alert' },
            { name: 'Button', plugin: 'button' },
            { name: 'Carousel', plugin: 'carousel' },
            { name: 'ScrollSpy', plugin: 'scrollspy' },
            { name: 'Toast', plugin: 'toast' }
        ];

        components.forEach(comp => {
            if ($.fn[comp.plugin]) {
                const Constructor = $.fn[comp.plugin].Constructor;

                // Bridge the constructor (e.g., bootstrap.Modal)
                window.bootstrap[comp.name] = Constructor;

                // Optional: Re-implement the static helpers if you use them
                if (Constructor && !window.bootstrap[comp.name].getInstance) {
                    window.bootstrap[comp.name].getInstance = (el) => {
                        return jQuery(el).data(`bs.${comp.plugin}`);
                    };
                    window.bootstrap[comp.name].getOrCreateInstance = (el, config) => {
                        return window.bootstrap[comp.name].getInstance(el) ||
                            new Constructor(el, config);
                    };
                }
            }
        });

        console.log("Bootstrap namespace successfully reconstructed from jQuery plugins.");
    }

    function initWhenReady(f) {
        window._init_labs.then(() => {
            try {
                f();
            } catch (e) {
                console.error(e);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => { initWhenReady(_init_labs); });
    } else {
        initWhenReady(_init_labs);
    }

    window._init_labs = new Promise((resolve, reject) => {
        function defineOdooModule() {
            odoo.define('leantoo_labs.init', ['@web/core/registry'], function (require) {
                "use strict";
                const registry = require('@web/core/registry');
                resolve();
                return {};
            });
        }
        if (window.$ && window.odoo && window.odoo.define) {
            defineOdooModule();
        } else {
            // Fallback: If Odoo's assets are still loading asynchronously, 
            // poll every 50ms until they are ready.
            var checkReady = setInterval(function () {
                if (window.$ && window.odoo && window.odoo.define) {
                    clearInterval(checkReady);
                    defineOdooModule();
                }
            }, 50);
        }
    });

})();
