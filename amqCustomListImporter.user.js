// ==UserScript==
// @name         AMQ Custom List Anime/Songs Importer
// @namespace    https://github.com/estee-amq
// @version      1.0
// @description  Imports Anime or songs to AMQ custom list using AMQ/anisongDB JSON files
// @author       este
// @match        https://animemusicquiz.com/*
// @downloadURL  https://github.com/estee-amq/scripts/raw/main/amqCustomListImporter.user.js
// @updateURL    https://github.com/estee-amq/scripts/raw/main/amqCustomListImporter.user.js
// @grant        none
// ==/UserScript==

(function() {
    "use strict";

    const loadInterval = setInterval(() => {
        if (window.customListHandler && window.socket && window.messageDisplayer) {
            clearInterval(loadInterval);
            initImporter();
        }
    }, 500);

    function initImporter() {
        console.log("[AMQ Importer] Loaded");

        const style = document.createElement("style");
        style.textContent = `
            #elCustomListHeader {
                display: flex !important;
                align-items: center;
                gap: 10px;
            }
            #amqImportCancelButton {
                cursor: pointer;
                padding: 8px 16px;
                background: #c62828;
                color: white;
                border-radius: 6px;
                font-size: 14px;
                font-weight: bold;
                display: none;
                pointer-events: auto !important;

                /* Top-right placement */
                position: fixed;
                top: 20px;
                right: 20px;

                z-index: 999999 !important;
            }
            #amqImportCancelButton:hover {
                background: #b71c1c;
            }
        `;
        document.head.appendChild(style);

        const $importBtn = $("#elCustomListImportButton");
        if ($importBtn.length === 0) return;

        const $newBtn = $(`
            <div id="elCustomListImportSongsButton" style="cursor:pointer;">
                <i class="fa fa-upload"></i>
            </div>
        `);

        const $cancelBtn = $(`
            <div id="amqImportCancelButton">Cancel Import</div>
        `);

        $importBtn.after($newBtn);
        $("body").append($cancelBtn);

        let queue = [];
        let queueRunning = false;
        let cancelRequested = false;

        let uiLocked = false;

        function lockUI() {
            if (uiLocked) return;
            uiLocked = true;

            $("#expandLibraryPage").css({
                "pointer-events": "none",
                "opacity": "0.4",
                "transition": "opacity 0.2s"
            });

            $cancelBtn.show();
        }

        function unlockUI() {
            if (!uiLocked) return;
            uiLocked = false;

            $("#expandLibraryPage").css({
                "pointer-events": "",
                "opacity": "",
                "transition": ""
            });

            $cancelBtn.hide();
        }

        function cancelImport() {
            cancelRequested = true;
            queue = [];
            queueRunning = false;
            unlockUI();

            messageDisplayer.displayMessage(
                "Import Cancelled",
                "No more entries will be added."
            );
        }

        $cancelBtn.on("click", cancelImport);

        function queueAddAnime(annId) {
            queue.push({ type: "anime", id: annId });
            if (!queueRunning) processQueue();
        }

        function queueAddSong(annSongId) {
            queue.push({ type: "song", id: annSongId });
            if (!queueRunning) processQueue();
        }

        function processQueue() {
            if (cancelRequested) {
                cancelRequested = false;
                queue = [];
                queueRunning = false;
                unlockUI();
                return;
            }

            if (queue.length === 0) {
                queueRunning = false;
                unlockUI();

                messageDisplayer.displayMessage(
                    "Import Complete",
                    "All entries have been added successfully."
                );
                return;
            }

            queueRunning = true;
            lockUI();

            const item = queue.shift();

            if (item.type === "anime") {
                customListHandler.addAnimeToActiveList(item.id);
            } else {
                customListHandler.addSongToActiveList(item.id);
            }

            setTimeout(processQueue, 150);
        }

        function extractEntries(json) {
            const animeIds = new Set();
            const songIds = [];

            if (Array.isArray(json)) {
                json.forEach(x => {
                    if (Number.isInteger(x.annId)) animeIds.add(x.annId);
                    if (Number.isInteger(x.annSongId)) songIds.push(x.annSongId);
                });
                return { animeIds: [...animeIds], songIds };
            }

            if (json.songs && Array.isArray(json.songs)) {
                json.songs.forEach(x => {
                    const info = x.songInfo;
                    if (!info) return;

                    if (Number.isInteger(info.annId)) animeIds.add(info.annId);
                    if (Number.isInteger(info.annSongId)) songIds.push(info.annSongId);
                });
                return { animeIds: [...animeIds], songIds };
            }

            return { animeIds: [], songIds: [] };
        }

        $newBtn.on("click", () => {
            const list = customListHandler.activeCustomList;

            if (!list) {
                messageDisplayer.displayMessage("No List Selected", "Select a list before importing.");
                return;
            }

            cancelRequested = false;

            const $fileInput = $("<input>", {
                type: "file",
                accept: ".json",
                style: "display:none"
            });

            $("body").append($fileInput);

            $fileInput.on("change", e => {
                const file = e.target.files[0];
                if (!file) return;

                const reader = new FileReader();
                reader.onload = evt => {
                    try {
                        const json = JSON.parse(evt.target.result);
                        const { animeIds, songIds } = extractEntries(json);

                        if (animeIds.length === 0 && songIds.length === 0) {
                            messageDisplayer.displayMessage("Invalid JSON", "No annId or annSongId found.");
                            return;
                        }

                        if (list.onlyAnime) {
                            animeIds.forEach(id => queueAddAnime(id));

                            messageDisplayer.displayMessage(
                                "Import Started",
                                `Queued ${animeIds.length} anime for import.`
                            );
                        } else {
                            songIds.forEach(id => queueAddSong(id));

                            messageDisplayer.displayMessage(
                                "Import Started",
                                `Queued ${songIds.length} songs for import.`
                            );
                        }

                    } catch (err) {
                        messageDisplayer.displayMessage("Invalid JSON", "Could not parse the file.");
                    }
                };

                reader.readAsText(file);
                $fileInput.remove();
            });

            $fileInput.click();
        });

        console.log("[AMQ Importer] Import button added");
    }
})();
