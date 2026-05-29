// ==UserScript==
// @name         AMQ Show English + Romaji anime answer
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Display English + Romaji anime names during answer results phase
// @author       este
// @match        https://animemusicquiz.com/*
// @downloadURL  https://github.com/estee-amq/scripts/raw/main/amqENJPAnswerDisplay.user.js
// @updateURL    https://github.com/estee-amq/scripts/raw/main/amqENJPAnswerDisplay.user.js
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    function waitForQuizInfo() {
        if (window.QuizInfoContainer && QuizInfoContainer.prototype.showInfo) {
            patchShowInfo();
        } else {
            setTimeout(waitForQuizInfo, 500);
        }
    }

    function patchShowInfo() {
        const originalShowInfo = QuizInfoContainer.prototype.showInfo;

        QuizInfoContainer.prototype.showInfo = function (...args) {
            const animeNames = args[0];

            originalShowInfo.apply(this, args);

            const english = animeNames.english || "";
            const romaji = animeNames.romaji || "";

            let primary, secondary;

            if (options.useRomajiNames) {
                primary = romaji;
                secondary = english;
            } else {
                primary = english;
                secondary = romaji;
            }

            let finalName;
            if (
                primary &&
                secondary &&
                primary.toLowerCase() !== secondary.toLowerCase()
            ) {
                finalName = `${primary}<br><span style="font-size: 0.8em; opacity: 0.8;">${secondary}</span>`;
            } else {
                finalName = primary || secondary;
            }

            this.$name.html(finalName);

            this.fitTextToContainer();
        };
    }

    waitForQuizInfo();
})();
