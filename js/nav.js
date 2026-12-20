(function () {
  var navHTML = '\
  <div class="nav-panel-overlay" id="nav-overlay"></div>\
  <nav class="nav-panel" id="nav-panel" aria-label="Site navigation">\
    <div class="nav-panel-header">\
      <span class="nav-panel-title">Navigation</span>\
      <button class="nav-panel-close" id="nav-close" aria-label="Close navigation">&times;</button>\
    </div>\
    <div class="nav-panel-body">\
      <a href="/" class="nav-home-link"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1.15rem; vertical-align: middle; margin-right: 6px; color: var(--ds-moon);">home</span><span>Home</span></a>\
      <a href="/signups" class="nav-home-link" style="margin-top: 4px;"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1.15rem; vertical-align: middle; margin-right: 6px; color: var(--accent-rose);">how_to_reg</span><span>Run Signups</span></a>\
      <a href="/profile" class="nav-home-link" style="margin-top: 4px;"><span class="material-symbols-outlined" aria-hidden="true" style="font-size: 1.15rem; vertical-align: middle; margin-right: 6px; color: var(--accent-purple);">person</span><span>My Profile</span></a>\
      <div class="nav-divider"></div>\
      <div class="nav-raid-group" id="nav-raid-ftb">\
        <div class="nav-raid-header nav-raid-toggle"><span>Forked Tower: Blood</span><span class="nav-raid-chevron">&#9656;</span></div>\
        <div class="nav-raid-pages">\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 1</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/demon-tablet" class="nav-page-link"><span>Demon Tablet</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/demon-tablet#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/demon-tablet#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftb/demon-tablet#ray-of-expulsion" class="nav-sub-link"><span>Ray of Expulsion Afar / Dangers Near</span></a>\
              <a href="/ftb/demon-tablet#demonograph" class="nav-sub-link"><span>Demonograph of Expulsion Afar / Dangers Near</span></a>\
              <a href="/ftb/demon-tablet#expulsion-reference" class="nav-sub-link"><span>Expulsion Afar / Dangers Near: Reference Images</span></a>\
              <a href="/ftb/demon-tablet#rotate" class="nav-sub-link"><span>Rotate Left / Right</span></a>\
              <a href="/ftb/demon-tablet#cometeor" class="nav-sub-link"><span>Cometeor of Expulsion Afar / Dangers Near</span></a>\
              <a href="/ftb/demon-tablet#summon-adds" class="nav-sub-link"><span>Summon: Adds Phase</span></a>\
              <a href="/ftb/demon-tablet#summon-statues" class="nav-sub-link"><span>Summon: Statues & Stack Towers</span></a>\
              <a href="/ftb/demon-tablet#how-to" class="nav-sub-link"><span>How Do We Resolve Mechanics?</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge traversal">Traversal</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/hallways" class="nav-page-link"><span>Central Passages</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/hallways#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/hallways#explosive-traps" class="nav-sub-link"><span>Explosive Traps</span></a>\
              <a href="/ftb/hallways#phantom-jobs" class="nav-sub-link"><span>Phantom Job Responsibilities</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 2</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/dead-stars" class="nav-page-link"><span>Dead Stars</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/dead-stars#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/dead-stars#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftb/dead-stars#slice-n-dice" class="nav-sub-link"><span>Slice \'n\' Dice</span></a>\
              <a href="/ftb/dead-stars#phobos" class="nav-sub-link"><span>Three-Body Problem: Phobos (Slimes)</span></a>\
              <a href="/ftb/dead-stars#jumping-cleaves" class="nav-sub-link"><span>Jumping Cleaves</span></a>\
              <a href="/ftb/dead-stars#delta-attack" class="nav-sub-link"><span>Delta Attack & Firestrike</span></a>\
              <a href="/ftb/dead-stars#nereid" class="nav-sub-link"><span>Three-Body Problem: Nereid (Snowballs)</span></a>\
              <a href="/ftb/dead-stars#triton" class="nav-sub-link"><span>Three-Body Problem: Triton (Fireballs)</span></a>\
              <a href="/ftb/dead-stars#soft-enrage" class="nav-sub-link"><span>Soft Enrage: Six-Handed Fistfight</span></a>\
              <a href="/ftb/dead-stars#how-to" class="nav-sub-link"><span>How Do We Resolve Mechanics?</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge traversal">Traversal</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/bridges" class="nav-page-link"><span>Pronged Passages</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/bridges#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/bridges#zone-1" class="nav-sub-link"><span>Zone 1</span></a>\
              <a href="/ftb/bridges#zone-2" class="nav-sub-link"><span>Zone 2</span></a>\
              <a href="/ftb/bridges#zone-3" class="nav-sub-link"><span>Zone 3</span></a>\
              <a href="/ftb/bridges#zone-4" class="nav-sub-link"><span>Zone 4: Progenitor &amp; Progenitrix</span></a>\
              <a href="/ftb/bridges#phantom-jobs" class="nav-sub-link"><span>Phantom Job Responsibilities</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 3</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/marble-dragon" class="nav-page-link"><span>Marble Dragon</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/marble-dragon#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/marble-dragon#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftb/marble-dragon#dread-deluge" class="nav-sub-link"><span>Dread Deluge</span></a>\
              <a href="/ftb/marble-dragon#draconiform" class="nav-sub-link"><span>Draconiform Motion</span></a>\
              <a href="/ftb/marble-dragon#imitation-rain" class="nav-sub-link"><span>Imitation Rain & Imitation Icicle / Frigid Twister</span></a>\
              <a href="/ftb/marble-dragon#adds-eternity" class="nav-sub-link"><span>Add Phase: Withering Eternity</span></a>\
              <a href="/ftb/marble-dragon#adds-party" class="nav-sub-link"><span>Add Phase: Party</span></a>\
              <a href="/ftb/marble-dragon#adds-tank" class="nav-sub-link"><span>Add Phase: Tank</span></a>\
              <a href="/ftb/marble-dragon#wicked-water" class="nav-sub-link"><span>Wicked Water</span></a>\
              <a href="/ftb/marble-dragon#towers" class="nav-sub-link"><span>Towers during Imitation Rain 4</span></a>\
              <a href="/ftb/marble-dragon#how-to" class="nav-sub-link"><span>How Do We Resolve Mechanics?</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge puzzle">Puzzle</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/lockwards" class="nav-page-link"><span>The Binding Lock</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/lockwards#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/lockwards#nw-golem" class="nav-sub-link"><span>Northwest: Guardian Golem</span></a>\
              <a href="/ftb/lockwards#w-berserker" class="nav-sub-link"><span>West: Guardian Berserker</span></a>\
              <a href="/ftb/lockwards#sw-wraith" class="nav-sub-link"><span>Southwest: Guardian Wraith</span></a>\
              <a href="/ftb/lockwards#ne-knight" class="nav-sub-link"><span>Northeast: Guardian Knight</span></a>\
              <a href="/ftb/lockwards#e-bats" class="nav-sub-link"><span>East: Guardian Bats</span></a>\
              <a href="/ftb/lockwards#se-weapon" class="nav-sub-link"><span>Southeast: Guardian Weapon</span></a>\
              <a href="/ftb/lockwards#pillars" class="nav-sub-link"><span>6 Pillars Puzzle</span></a>\
              <a href="/ftb/lockwards#lockwards-section" class="nav-sub-link"><span>The Lockwards</span></a>\
              <a href="/ftb/lockwards#phantom-jobs" class="nav-sub-link"><span>Phantom Job Responsibilities</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 4</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/magitaur" class="nav-page-link"><span>Magitaur</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/magitaur#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/magitaur#simulator" class="nav-sub-link"><span>Simulator</span></a>\
              <a href="/ftb/magitaur#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftb/magitaur#weapon-mechanics" class="nav-sub-link"><span>Weapon Mechanics: Axe and Lance</span></a>\
              <a href="/ftb/magitaur#assassins-dagger" class="nav-sub-link"><span>Assassin\'s Dagger</span></a>\
              <a href="/ftb/magitaur#forked-fury" class="nav-sub-link"><span>Forked Fury</span></a>\
              <a href="/ftb/magitaur#conduits" class="nav-sub-link"><span>Conduits (Canisters)</span></a>\
              <a href="/ftb/magitaur#sages-staff" class="nav-sub-link"><span>Sage\'s Staff</span></a>\
              <a href="/ftb/magitaur#rune-axe" class="nav-sub-link"><span>Rune Axe</span></a>\
              <a href="/ftb/magitaur#holy-lance" class="nav-sub-link"><span>Holy Lance</span></a>\
              <a href="/ftb/magitaur#how-to" class="nav-sub-link"><span>How Do We Resolve Mechanics?</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge additional">Phantom Job</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/phantom-jobs" class="nav-page-link"><span>Phantom Jobs</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/phantom-jobs#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/phantom-jobs#knight" class="nav-sub-link"><span>Knight</span></a>\
              <a href="/ftb/phantom-jobs#bard" class="nav-sub-link"><span>Bard</span></a>\
              <a href="/ftb/phantom-jobs#geomancer" class="nav-sub-link"><span>Geomancer</span></a>\
              <a href="/ftb/phantom-jobs#time-mage" class="nav-sub-link"><span>Time Mage</span></a>\
              <a href="/ftb/phantom-jobs#thief" class="nav-sub-link"><span>Thief</span></a>\
              <a href="/ftb/phantom-jobs#ranger" class="nav-sub-link"><span>Ranger</span></a>\
              <a href="/ftb/phantom-jobs#samurai" class="nav-sub-link"><span>Samurai</span></a>\
              <a href="/ftb/phantom-jobs#cannoneer" class="nav-sub-link"><span>Cannoneer</span></a>\
              <a href="/ftb/phantom-jobs#dancer" class="nav-sub-link"><span>Dancer</span></a>\
              <a href="/ftb/phantom-jobs#mystic-knight" class="nav-sub-link"><span>Mystic Knight</span></a>\
              <a href="/ftb/phantom-jobs#chemist" class="nav-sub-link"><span>Chemist/White Mage</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge additional">Phantom Job</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftb/phantom-berserker" class="nav-page-link"><span>Phantom Berserker</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftb/phantom-berserker#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftb/phantom-berserker#remove-mit-macros" class="nav-sub-link"><span>Remove Mitigation Macros</span></a>\
              <a href="/ftb/phantom-berserker#boss1" class="nav-sub-link"><span>Boss 1: Demon Tablet</span></a>\
              <a href="/ftb/phantom-berserker#boss2" class="nav-sub-link"><span>Boss 2: Dead Stars</span></a>\
              <a href="/ftb/phantom-berserker#boss3" class="nav-sub-link"><span>Boss 3: Marble Dragon</span></a>\
              <a href="/ftb/phantom-berserker#boss4" class="nav-sub-link"><span>Boss 4: Magitaur</span></a>\
            </div>\
          </div>\
        </div>\
      </div>\
      <div class="nav-divider"></div>\
      <div class="nav-raid-group" id="nav-raid-ftm">\
        <div class="nav-raid-header nav-raid-toggle"><span>Forked Tower: Magic (Extreme)</span><span class="nav-raid-chevron">&#9656;</span></div>\
        <div class="nav-raid-pages">\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 1</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/two-headed-aevis" class="nav-page-link"><span>Two-headed Aevis</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/two-headed-aevis#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/two-headed-aevis#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftm/two-headed-aevis#buffet" class="nav-sub-link"><span>Buffet</span></a>\
              <a href="/ftm/two-headed-aevis#breath-and-fugue" class="nav-sub-link"><span>Breath and Fugue</span></a>\
              <a href="/ftm/two-headed-aevis#blazeloop-and-crossblaze" class="nav-sub-link"><span>Blazeloop and Crossblaze</span></a>\
              <a href="/ftm/two-headed-aevis#arcane-revelation-1" class="nav-sub-link"><span>Arcane Revelation 1</span></a>\
              <a href="/ftm/two-headed-aevis#breathy-duet" class="nav-sub-link"><span>Summon &amp; Breathy Duet</span></a>\
              <a href="/ftm/two-headed-aevis#arcane-revelation-2" class="nav-sub-link"><span>Arcane Revelation 2</span></a>\
              <a href="/ftm/two-headed-aevis#hissing-resonance" class="nav-sub-link"><span>Hissing Resonance</span></a>\
              <a href="/ftm/two-headed-aevis#waymarks" class="nav-sub-link"><span>Waymarks</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge traversal">Traversal</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/bridgeways" class="nav-page-link"><span>Lower Passages</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/bridgeways#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/bridgeways#explosive-traps" class="nav-sub-link"><span>Explosive Traps &amp; Hazards</span></a>\
              <a href="/ftm/bridgeways#mechanics" class="nav-sub-link"><span>Mechanics &amp; Progression</span></a>\
              <a href="/ftm/bridgeways#phantom-jobs" class="nav-sub-link"><span>Phantom Job Responsibilities</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 2</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/sword-dancer" class="nav-page-link"><span>Sword Dancer</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/sword-dancer#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/sword-dancer#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftm/sword-dancer#throwing-swords" class="nav-sub-link"><span>Throwing Swords &amp; Martial Mystique</span></a>\
              <a href="/ftm/sword-dancer#cycloswords-unsheathed-1" class="nav-sub-link"><span>Cycloswords Unsheathed 1</span></a>\
              <a href="/ftm/sword-dancer#sword-dance" class="nav-sub-link"><span>Sword Dance</span></a>\
              <a href="/ftm/sword-dancer#leaping-lift" class="nav-sub-link"><span>Leaping Lift</span></a>\
              <a href="/ftm/sword-dancer#cycloswords-unsheathed-2" class="nav-sub-link"><span>Cycloswords Unsheathed 2</span></a>\
              <a href="/ftm/sword-dancer#cycloswords-unsheathed-3" class="nav-sub-link"><span>Cycloswords Unsheathed 3</span></a>\
              <a href="/ftm/sword-dancer#waymarks" class="nav-sub-link"><span>Waymarks</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge traversal">Traversal</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/bridge" class="nav-page-link"><span>Central Mezzanine</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/bridge#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/bridge#explosive-traps" class="nav-sub-link"><span>Explosive Traps</span></a>\
              <a href="/ftm/bridge#secret-nook" class="nav-sub-link"><span>Secret Nook &amp; Entrap</span></a>\
              <a href="/ftm/bridge#mechanics" class="nav-sub-link"><span>Mechanics &amp; Progression</span></a>\
              <a href="/ftm/bridge#phantom-jobs" class="nav-sub-link"><span>Phantom Job Responsibilities</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge mini-boss">Mini-Boss</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/storm-generators" class="nav-page-link"><span>Storm Generators</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/storm-generators#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/storm-generators#cyclops" class="nav-sub-link"><span>Cyclops</span></a>\
              <a href="/ftm/storm-generators#slimes" class="nav-sub-link"><span>Slimes</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 3</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/necrophobia" class="nav-page-link"><span>Necrophobia</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/necrophobia#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/necrophobia#simulator" class="nav-sub-link"><span>Simulator</span></a>\
              <a href="/ftm/necrophobia#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftm/necrophobia#death-shroud-1" class="nav-sub-link"><span>Death Shroud 1</span></a>\
              <a href="/ftm/necrophobia#dark-current" class="nav-sub-link"><span>Dark Current &amp; Vacuum Wave</span></a>\
              <a href="/ftm/necrophobia#death-shroud-2" class="nav-sub-link"><span>Death Shroud 2</span></a>\
              <a href="/ftm/necrophobia#fertile-ground" class="nav-sub-link"><span>Fertile Ground</span></a>\
              <a href="/ftm/necrophobia#waymarks" class="nav-sub-link"><span>Waymarks</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge puzzle">Puzzle</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/clockwards" class="nav-page-link"><span>Tower Curseclocks</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/clockwards#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/clockwards#the-puzzle" class="nav-sub-link"><span>The Puzzle</span></a>\
              <a href="/ftm/clockwards#lockward" class="nav-sub-link"><span>Lockward</span></a>\
              <a href="/ftm/clockwards#calculator" class="nav-sub-link"><span>Calculator</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 4</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/the-index" class="nav-page-link"><span>The Index</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/the-index#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/the-index#timeline" class="nav-sub-link"><span>Fight Timeline</span></a>\
              <a href="/ftm/the-index#quadrilogy" class="nav-sub-link"><span>Quadrilogy of Implements</span></a>\
              <a href="/ftm/the-index#all-knowing-flames" class="nav-sub-link"><span>All-Knowing Flames</span></a>\
              <a href="/ftm/the-index#elemental-rings" class="nav-sub-link"><span>Elemental Rings</span></a>\
              <a href="/ftm/the-index#elementary-expansion" class="nav-sub-link"><span>Elementary Expansion</span></a>\
              <a href="/ftm/the-index#elementary-chemistry" class="nav-sub-link"><span>Elementary Chemistry</span></a>\
              <a href="/ftm/the-index#summon" class="nav-sub-link"><span>Summon</span></a>\
              <a href="/ftm/the-index#elementary-evocation" class="nav-sub-link"><span>Elementary Evocation</span></a>\
              <a href="/ftm/the-index#mitigation" class="nav-sub-link"><span>Mitigation</span></a>\
              <a href="/ftm/the-index#waymarks" class="nav-sub-link"><span>Waymarks</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge additional">Phantom Job</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ftm/phantom-jobs" class="nav-page-link"><span>Phantom Jobs</span></a>\
            <div class="nav-sub-links">\
              <a href="/ftm/phantom-jobs#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ftm/phantom-jobs#knight" class="nav-sub-link"><span>Knight</span></a>\
              <a href="/ftm/phantom-jobs#bard" class="nav-sub-link"><span>Bard</span></a>\
              <a href="/ftm/phantom-jobs#time-mage" class="nav-sub-link"><span>Time Mage</span></a>\
              <a href="/ftm/phantom-jobs#thief" class="nav-sub-link"><span>Thief</span></a>\
              <a href="/ftm/phantom-jobs#ranger" class="nav-sub-link"><span>Ranger</span></a>\
              <a href="/ftm/phantom-jobs#samurai" class="nav-sub-link"><span>Samurai</span></a>\
              <a href="/ftm/phantom-jobs#cannoneer" class="nav-sub-link"><span>Cannoneer</span></a>\
              <a href="/ftm/phantom-jobs#dancer" class="nav-sub-link"><span>Dancer</span></a>\
              <a href="/ftm/phantom-jobs#mystic-knight" class="nav-sub-link"><span>Mystic Knight</span></a>\
              <a href="/ftm/phantom-jobs#chemist" class="nav-sub-link"><span>Chemist/White Mage</span></a>\
              <a href="/ftm/phantom-jobs#black-mage" class="nav-sub-link"><span>Black Mage</span></a>\
            </div>\
          </div>\
        </div>\
      </div>\
      <div class="nav-divider"></div>\
      <div class="nav-raid-group" id="nav-raid-cod">\
        <div class="nav-raid-header nav-raid-toggle"><span>Cloud of Darkness (Chaotic)</span><span class="nav-raid-chevron">&#9656;</span></div>\
        <div class="nav-raid-pages">\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Phase 0</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/chaotic/phase-0" class="nav-page-link"><span>Phase 0</span></a>\
            <div class="nav-sub-links">\
              <a href="/chaotic/phase-0#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/chaotic/phase-0#timeline" class="nav-sub-link"><span>Phase Timeline</span></a>\
              <a href="/chaotic/phase-0#blade-of-darkness" class="nav-sub-link"><span>Blade of Darkness</span></a>\
              <a href="/chaotic/phase-0#deluge-of-darkness" class="nav-sub-link"><span>Deluge of Darkness</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Phase 1</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/chaotic/phase-1" class="nav-page-link"><span>Phase 1 (Diamond)</span></a>\
            <div class="nav-sub-links">\
              <a href="/chaotic/phase-1#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/chaotic/phase-1#timeline" class="nav-sub-link"><span>Phase Timeline</span></a>\
              <a href="/chaotic/phase-1#auto-attacks" class="nav-sub-link"><span>Auto-Attacks & Tank Swap</span></a>\
              <a href="/chaotic/phase-1#grim-embrace" class="nav-sub-link"><span>Grim Embrace</span></a>\
              <a href="/chaotic/phase-1#cloudlets" class="nav-sub-link"><span>Cloudlets & Lasers</span></a>\
              <a href="/chaotic/phase-1#flares-and-unholy" class="nav-sub-link"><span>Flares & Unholy Darkness</span></a>\
              <a href="/chaotic/phase-1#rapid-sequence" class="nav-sub-link"><span>Rapid-Sequence Particle Beam</span></a>\
              <a href="/chaotic/phase-1#break-iv" class="nav-sub-link"><span>Break IV (Sinister Eyes)</span></a>\
              <a href="/chaotic/phase-1#stored-spells" class="nav-sub-link"><span>Stored Enaero & Endeath</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Phase 2</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/chaotic/phase-2" class="nav-page-link"><span>Phase 2 (Tiles)</span></a>\
            <div class="nav-sub-links">\
              <a href="/chaotic/phase-2#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/chaotic/phase-2#timeline" class="nav-sub-link"><span>Phase Timeline</span></a>\
              <a href="/chaotic/phase-2#tile-rules" class="nav-sub-link"><span>Tiles</span></a>\
              <a href="/chaotic/phase-2#third-art-of-darkness" class="nav-sub-link"><span>The Third Art of Darkness</span></a>\
              <a href="/chaotic/phase-2#particle-concentration" class="nav-sub-link"><span>Particle Concentration</span></a>\
              <a href="/chaotic/phase-2#ghastly-gloom" class="nav-sub-link"><span>Ghastly Gloom</span></a>\
              <a href="/chaotic/phase-2#curse-of-darkness" class="nav-sub-link"><span>Curse of Darkness</span></a>\
              <a href="/chaotic/phase-2#seeds-and-vines" class="nav-sub-link"><span>Evil Seeds & Thorny Vine</span></a>\
              <a href="/chaotic/phase-2#spread-and-stacks" class="nav-sub-link"><span>Spread AoEs & Line Stacks</span></a>\
              <a href="/chaotic/phase-2#active-pivot" class="nav-sub-link"><span>Active-Pivot Particle Beam</span></a>\
              <a href="/chaotic/phase-2#looming-chaos" class="nav-sub-link"><span>Looming Chaos (Swap)</span></a>\
              <a href="/chaotic/phase-2#feint-particle-beam" class="nav-sub-link"><span>Feint Particle Beam</span></a>\
              <a href="/chaotic/phase-2#evaporation" class="nav-sub-link"><span>Evaporation</span></a>\
            </div>\
          </div>\
        </div>\
      </div>\
      <div class="nav-divider"></div>\
      <div class="nav-raid-group" id="nav-raid-ba">\
        <div class="nav-raid-header nav-raid-toggle"><span>Baldesion Arsenal</span><span class="nav-raid-chevron">&#9656;</span></div>\
        <div class="nav-raid-pages">\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 1 (West)</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ba/art" class="nav-page-link"><span>Art</span></a>\
            <div class="nav-sub-links">\
              <a href="/ba/art#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ba/art#core-attacks" class="nav-sub-link"><span>Thricecull &amp; Acallam na Senorach</span></a>\
              <a href="/ba/art#mythcall" class="nav-sub-link"><span>Legendcarver, Legendspinner &amp; Mythcall</span></a>\
              <a href="/ba/art#legendary-geas" class="nav-sub-link"><span>Legendary Geas &amp; Defilers\' Deserts</span></a>\
              <a href="/ba/art#pitfall-piercing-dark" class="nav-sub-link"><span>Pitfall &amp; Piercing Dark</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 1 (East)</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ba/owain" class="nav-page-link"><span>Owain</span></a>\
            <div class="nav-sub-links">\
              <a href="/ba/owain#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ba/owain#core-attacks" class="nav-sub-link"><span>Thricecull &amp; Acallam na Senorach</span></a>\
              <a href="/ba/owain#elemental-magicks" class="nav-sub-link"><span>Elemental Shift, Mythcall &amp; Elemental Magicks</span></a>\
              <a href="/ba/owain#ivory-palm" class="nav-sub-link"><span>Ivory Palm</span></a>\
              <a href="/ba/owain#spiritcull-imbas" class="nav-sub-link"><span>Spiritcull, Legendary Imbas &amp; Piercing Light</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 2</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ba/raiden" class="nav-page-link"><span>Raiden</span></a>\
            <div class="nav-sub-links">\
              <a href="/ba/raiden#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ba/raiden#core-attacks" class="nav-sub-link"><span>Spirits of the Fallen, Shingan &amp; Thundercall</span></a>\
              <a href="/ba/raiden#ame-no-sakahoko" class="nav-sub-link"><span>Ame-no-Sakahoko &amp; Whirling Zantetsuken</span></a>\
              <a href="/ba/raiden#lateral-zantetsuken" class="nav-sub-link"><span>Lateral Zantetsuken &amp; Ball Lightning</span></a>\
              <a href="/ba/raiden#lancing-bolts" class="nav-sub-link"><span>Lancing Bolts &amp; Ultimate Zantetsuken</span></a>\
              <a href="/ba/raiden#arena-hazards" class="nav-sub-link"><span>Cloud to Ground, Bitter Barbs &amp; Booming Lament</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 3</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ba/absolute-virtue" class="nav-page-link"><span>Absolute Virtue</span></a>\
            <div class="nav-sub-links">\
              <a href="/ba/absolute-virtue#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ba/absolute-virtue#eidos" class="nav-sub-link"><span>Eidos, Meteor &amp; Auroral Wind</span></a>\
              <a href="/ba/absolute-virtue#hostile-aspect" class="nav-sub-link"><span>Hostile Aspect</span></a>\
              <a href="/ba/absolute-virtue#impact-stream" class="nav-sub-link"><span>Impact Stream &amp; Explosive Impulse</span></a>\
              <a href="/ba/absolute-virtue#turbulent-aether" class="nav-sub-link"><span>Turbulent Aether &amp; Medusa Javelin</span></a>\
              <a href="/ba/absolute-virtue#call-wyvern" class="nav-sub-link"><span>Call Wyvern (Aern\'s Wynav)</span></a>\
            </div>\
          </div>\
          <div class="nav-section">\
            <div class="nav-section-label nav-section-toggle"><span class="nav-badge boss">Boss 4</span><span class="nav-chevron">&#9656;</span></div>\
            <a href="/ba/proto-ozma" class="nav-page-link"><span>Proto-Ozma</span></a>\
            <div class="nav-sub-links">\
              <a href="/ba/proto-ozma#overview" class="nav-sub-link"><span>Overview</span></a>\
              <a href="/ba/proto-ozma#sphere-black-hole" class="nav-sub-link"><span>Sphere Form &amp; Black Hole</span></a>\
              <a href="/ba/proto-ozma#star-form" class="nav-sub-link"><span>Star Form (Stellation)</span></a>\
              <a href="/ba/proto-ozma#cube-form" class="nav-sub-link"><span>Cube Form</span></a>\
              <a href="/ba/proto-ozma#pyramid-form" class="nav-sub-link"><span>Pyramid Form</span></a>\
            </div>\
          </div>\
        </div>\
      </div>\
    </div>\
  </nav>';

  var isFile = window.location.protocol === 'file:';
  var inFTB = window.location.pathname.indexOf('/ftb/') !== -1;
  var inFTM = window.location.pathname.indexOf('/ftm/') !== -1;
  var inCOD = window.location.pathname.indexOf('/chaotic/') !== -1;
  var inBA = window.location.pathname.indexOf('/ba/') !== -1;
  if (isFile) {
    var prefix = (inFTB || inFTM || inCOD || inBA) ? '../' : './';
    navHTML = navHTML
      .replace('href="/" class="nav-home-link"', 'href="' + prefix + 'index.html" class="nav-home-link"')
      .replace('href="/signups" class="nav-home-link"', 'href="' + prefix + 'signups.html" class="nav-home-link"')
      .replace('href="/profile" class="nav-home-link"', 'href="' + prefix + 'profile.html" class="nav-home-link"')
      .replace(/href="\/(ftb|ftm|chaotic|ba)\/([^"#]+)(#[^"]*)?"/g, function (m, folder, page, hash) {
        return 'href="' + prefix + folder + '/' + page + '.html' + (hash || '') + '"';
      });

    document.querySelectorAll('.header-inner a[href="/"], .breadcrumb a[href^="/"], .section-nav a.nav-home[href^="/"]').forEach(function (a) {
      var href = a.getAttribute('href');
      var hashIdx = href.indexOf('#');
      var hashPart = hashIdx !== -1 ? href.slice(hashIdx) : '';
      a.setAttribute('href', prefix + 'index.html' + hashPart);
    });
  }

  document.body.insertAdjacentHTML('beforeend', navHTML);

  var toggle  = document.getElementById('nav-toggle');
  var panel   = document.getElementById('nav-panel');
  var overlay = document.getElementById('nav-overlay');
  var close   = document.getElementById('nav-close');
  panel.setAttribute('aria-hidden', 'true');

  function openNav() {
    panel.classList.add('open');
    overlay.classList.add('open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    if (close) close.focus();
  }

  function closeNav(restoreFocus) {
    if (!panel.classList.contains('open')) return;
    panel.classList.remove('open');
    overlay.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) toggle.focus();
    }
  }

  if (toggle) {
    toggle.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
    toggle.addEventListener('click', openNav);
  }
  close.addEventListener('click', function () { closeNav(true); });
  overlay.addEventListener('click', function () { closeNav(true); });

  document.addEventListener('keydown', function (e) {
    if (panel.classList.contains('open')) {
      if (e.key === 'Escape') {
        closeNav(true);
        return;
      }
      if (e.key === 'Tab') {
        var focusables = Array.prototype.slice.call(panel.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]'));
        if (focusables.length) {
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }
  });

  document.querySelectorAll('.nav-sub-link, .nav-page-link, .nav-home-link').forEach(function (link) {
    link.addEventListener('click', function () { closeNav(false); });
  });

  document.querySelectorAll('.nav-section-toggle').forEach(function (el) {
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-expanded', 'false');
    function toggleSection() {
      var section = el.closest('.nav-section');
      var isExpanded = section.classList.toggle('expanded');
      el.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    }
    el.addEventListener('click', toggleSection);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleSection();
      }
    });
  });

  document.querySelectorAll('.nav-raid-toggle').forEach(function (el) {
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-expanded', 'false');
    function toggleRaid() {
      var group = el.closest('.nav-raid-group');
      var isExpanded = group.classList.toggle('expanded');
      el.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    }
    el.addEventListener('click', toggleRaid);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleRaid();
      }
    });
  });

  var currentPath = window.location.pathname
    .replace(/\/index\.html$|\/index$|\.html$/, '')
    .replace(/\/$/, '') || '/';

  document.querySelectorAll('.nav-page-link, .nav-home-link').forEach(function (link) {
    var hrefAttr = link.getAttribute('href');
    if (!hrefAttr) return;
    var linkPath = hrefAttr.split('#')[0]
      .replace(/^\.\.\//, '/')
      .replace(/^\.\//, '/')
      .replace(/^[^\/]/, '/$&')
      .replace(/\/index\.html$|\/index$|\.html$/, '')
      .replace(/\/$/, '') || '/';

    var isMatch = (linkPath === currentPath) || (linkPath !== '/' && currentPath.length > linkPath.length && currentPath.slice(-linkPath.length) === linkPath);
    if (isMatch) {
      link.classList.add('nav-current');
      var section = link.closest('.nav-section');
      if (section) {
        section.classList.add('expanded');
        var secToggle = section.querySelector('.nav-section-toggle');
        if (secToggle) secToggle.setAttribute('aria-expanded', 'true');
      }
      var raidGroup = link.closest('.nav-raid-group');
      if (raidGroup) {
        raidGroup.classList.add('expanded');
        var raidToggle = raidGroup.querySelector('.nav-raid-toggle');
        if (raidToggle) raidToggle.setAttribute('aria-expanded', 'true');
      }
    }
  });

  // Enhance guide pages with a desktop 2-column workspace layout & sticky TOC sidebar
  var mainEl = document.querySelector('main.main-content');
  var pageHeader = mainEl ? mainEl.querySelector('.page-header') : null;
  var contentCards = mainEl ? Array.prototype.slice.call(mainEl.querySelectorAll('.content-card[id]')) : [];

  if (mainEl && pageHeader && contentCards.length > 0 && !mainEl.querySelector('.guide-workspace-grid')) {
    var workspaceGrid = document.createElement('div');
    workspaceGrid.className = 'guide-workspace-grid';

    var sidebar = document.createElement('aside');
    sidebar.className = 'guide-sidebar';
    sidebar.setAttribute('aria-label', 'Guide navigation');

    // 1. On This Page (TOC Card)
    var tocCard = document.createElement('div');
    tocCard.className = 'guide-sidebar-card guide-toc-card';
    var tocHeading = document.createElement('div');
    tocHeading.className = 'guide-sidebar-heading';
    tocHeading.innerHTML = '<span class="material-symbols-outlined" aria-hidden="true">toc</span><span>On This Page</span>';
    tocCard.appendChild(tocHeading);

    var tocList = document.createElement('nav');
    tocList.className = 'guide-toc-list';
    var tocLinks = [];

    contentCards.forEach(function (card, idx) {
      var id = card.getAttribute('id');
      var h2 = card.querySelector('.card-heading');
      if (!id || !h2) return;
      var a = document.createElement('a');
      a.href = '#' + id;
      a.className = 'guide-toc-link' + (idx === 0 ? ' active' : '');
      a.setAttribute('data-target', id);
      a.textContent = h2.textContent.trim();
      tocList.appendChild(a);
      tocLinks.push({ id: id, el: card, link: a });
    });

    tocCard.appendChild(tocList);
    sidebar.appendChild(tocCard);

    var isPhantomJobsPage = window.location.pathname.indexOf('phantom-jobs') !== -1;

    var mainCol = document.createElement('div');
    mainCol.className = 'guide-main-col';

    var jobsGrid = null;
    if (isPhantomJobsPage && contentCards.length > 2) {
      jobsGrid = document.createElement('div');
      jobsGrid.className = 'guide-cards-grid';
    }

    contentCards.forEach(function (card) {
      if (jobsGrid && card.getAttribute('id') !== 'overview') {
        jobsGrid.appendChild(card);
      } else {
        mainCol.appendChild(card);
      }
    });

    if (jobsGrid && jobsGrid.children.length > 0) {
      mainCol.appendChild(jobsGrid);
    }

    var sectionNav = mainEl.querySelector('.section-nav');
    if (sectionNav) {
      mainCol.appendChild(sectionNav);
    }

    workspaceGrid.appendChild(sidebar);
    workspaceGrid.appendChild(mainCol);
    var guideBodyWrap = mainEl.querySelector(':scope > .ds-guide-body-wrap');
    (guideBodyWrap || mainEl).appendChild(workspaceGrid);

    if (window.__alnrDreamscapeEngine && typeof window.__alnrDreamscapeEngine.mountGuideMotion === 'function') {
      window.__alnrDreamscapeEngine.mountGuideMotion();
    }

    // Scroll-spy for TOC links
    var ticking = false;
    function updateActiveToc() {
      ticking = false;
      if (!tocLinks.length) return;
      var scrollThreshold = 130;
      var activeItem = tocLinks[0];
      for (var i = 0; i < tocLinks.length; i++) {
        var rect = tocLinks[i].el.getBoundingClientRect();
        if (rect.top <= scrollThreshold) {
          activeItem = tocLinks[i];
        } else {
          break;
        }
      }
      tocLinks.forEach(function (item) {
        if (item === activeItem) {
          item.link.classList.add('active');
        } else {
          item.link.classList.remove('active');
        }
      });
    }

    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(updateActiveToc);
        ticking = true;
      }
    }, { passive: true });
    updateActiveToc();
  }

  // ── Site-Wide Header Profile Icon & Account Popover ───────────────────────
  (function initHeaderProfilePopover() {
    var headerInner = document.querySelector('.site-header .header-inner');
    if (!headerInner || document.getElementById('header-profile-wrap')) return;

    var cfg = window.ALNR_CONFIG || {};
    var API_URL = (typeof cfg.getApiUrl === 'function') ? cfg.getApiUrl(true) : (cfg.API_URL || 'https://api.alatenightreborn.com');
    var DISCORD_CLIENT_ID = cfg.DISCORD_CLIENT_ID || '1526282207185080411';

    var state = {
      user: null,
      loaded: false,
      outdatedPrefs: false,
      onSignOut: null,
      onLogin: null
    };

    var ICONS = {
      person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
      warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;flex-shrink:0;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
      discord: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>'
    };

    function esc(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function startDefaultDiscordLogin() {
      if (typeof state.onLogin === 'function') {
        state.onLogin();
        return;
      }
      var oauthState = '';
      try {
        var arr = new Uint8Array(16);
        window.crypto.getRandomValues(arr);
        oauthState = Array.from(arr, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      } catch (e) {
        oauthState = Math.random().toString(36).slice(2) + Date.now().toString(36);
      }
      var redirectUri = window.location.origin + '/signups';
      try {
        sessionStorage.setItem('alnr_oauth_state', oauthState);
        sessionStorage.setItem('alnr_post_auth_redirect', window.location.pathname + window.location.search);
      } catch (e) {}
      var url = 'https://discord.com/oauth2/authorize?client_id=' + DISCORD_CLIENT_ID +
        '&response_type=code&redirect_uri=' + encodeURIComponent(redirectUri) +
        '&scope=identify&state=' + encodeURIComponent(oauthState);
      window.location.href = url;
    }

    function performDefaultSignOut() {
      if (typeof state.onSignOut === 'function') {
        togglePopover(false);
        state.onSignOut();
        return;
      }
      fetch(API_URL + '/api/public/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'include'
      }).catch(function () {}).finally(function () {
        try { localStorage.removeItem('alnr_session_token'); } catch (e) {}
        state.user = null;
        togglePopover(false);
        renderPopover();
      });
    }

    var wrap = document.createElement('div');
    wrap.className = 'header-profile-wrap';
    wrap.id = 'header-profile-wrap';

    var avatarBtn = document.createElement('button');
    avatarBtn.type = 'button';
    avatarBtn.className = 'header-avatar-btn';
    avatarBtn.id = 'header-profile-btn';
    avatarBtn.setAttribute('aria-label', 'Account and theme menu');
    avatarBtn.setAttribute('aria-haspopup', 'true');
    avatarBtn.setAttribute('aria-expanded', 'false');

    var popover = document.createElement('div');
    popover.className = 'header-popover';
    popover.id = 'header-profile-popover';
    popover.setAttribute('role', 'dialog');

    wrap.appendChild(avatarBtn);
    wrap.appendChild(popover);

    var navToggleBtn = document.getElementById('nav-toggle');
    if (navToggleBtn && navToggleBtn.parentNode === headerInner) {
      headerInner.insertBefore(wrap, navToggleBtn);
    } else {
      headerInner.appendChild(wrap);
    }

    function togglePopover(force) {
      var willOpen = typeof force === 'boolean' ? force : !wrap.classList.contains('open');
      if (willOpen && window.alnrTheme && typeof window.alnrTheme.closeDropdown === 'function') {
        window.alnrTheme.closeDropdown();
      }
      if (willOpen && window.alnrHeaderLive && typeof window.alnrHeaderLive.close === 'function') {
        window.alnrHeaderLive.close();
      }
      wrap.classList.toggle('open', willOpen);
      avatarBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    function renderPopover() {
      var u = state.user;
      var hasWarn = false;

      if (!u) {
        avatarBtn.className = 'header-avatar-btn';
        avatarBtn.innerHTML = '<span style="display:inline-flex;width:17px;height:17px;">' + ICONS.person + '</span>';
        popover.innerHTML =
          '<div class="popover-signin-box" style="border-bottom: none;">' +
            '<button type="button" class="popover-discord-btn" id="pop-btn-login">' + ICONS.discord + '<span>Connect Discord</span></button>' +
          '</div>';
      } else {
        var inGuild = Boolean(u.is_in_guild);
        var isVerified = Boolean(u.is_verified);
        hasWarn = (!inGuild) || (!isVerified) || Boolean(state.outdatedPrefs);

        avatarBtn.className = 'header-avatar-btn' + (u.avatar_url ? ' has-avatar' : '') + (hasWarn ? ' has-warn' : '');
        var dotHtml = hasWarn
          ? '<span class="header-avatar-dot warn">!</span>'
          : '<span class="header-avatar-dot ok"></span>';
        var avatarImgHtml = u.avatar_url
          ? '<img src="' + esc(u.avatar_url) + '" alt="Avatar" class="header-avatar-img" />'
          : '<span style="display:inline-flex;width:17px;height:17px;">' + ICONS.person + '</span>';
        avatarBtn.innerHTML = avatarImgHtml + dotHtml;

        var statusPill = !inGuild
          ? '<span class="popover-status-pill unverified">Not in Server</span>'
          : (isVerified
            ? '<span class="popover-status-pill verified">Verified</span>'
            : '<span class="popover-status-pill unverified">Unverified</span>');

        var charSub = u.character_name
          ? '<div class="popover-user-char">' + esc(u.character_name) + '</div>'
          : '<div class="popover-user-char" style="opacity:0.75;">No character linked</div>';

        var warnHtml = '';
        if (!inGuild) {
          warnHtml =
            '<div class="popover-warn-box">' +
              '<div class="popover-warn-title">' + ICONS.warn + '<span>Not in Discord Server</span></div>' +
              '<a href="https://discord.gg/alnr" target="_blank" rel="noopener" class="popover-verify-btn">Join Discord</a>' +
            '</div>';
        } else if (!isVerified) {
          warnHtml =
            '<div class="popover-warn-box">' +
              '<div class="popover-warn-title">' + ICONS.warn + '<span>Character Not Verified</span></div>' +
              '<a href="/profile?tab=verify" data-pop-profile-tab="verify" class="popover-verify-btn">Verify Character</a>' +
            '</div>';
        }

        var prefsDotHtml = state.outdatedPrefs ? '<span class="popover-alert-dot">!</span>' : '';
        var dashHtml = (u.can_access_dashboard || u.dashboard_role || u.is_owner)
          ? '<a href="/dashboard" class="popover-item is-dash"><span class="popover-item-left">' + ICONS.bolt + '<span>Host Dashboard</span></span></a>'
          : '';

        popover.innerHTML =
          '<div class="popover-user-head">' +
            (u.avatar_url ? '<img src="' + esc(u.avatar_url) + '" alt="Avatar" class="popover-avatar-lg" />' : '') +
            '<div style="min-width:0;flex:1;">' +
              '<div class="popover-user-name-row"><span>' + esc(u.global_name || u.username) + '</span>' + statusPill + '</div>' +
              charSub +
              '<div class="popover-user-handle">@' + esc(u.username) + '</div>' +
            '</div>' +
          '</div>' +
          warnHtml +
          '<div class="popover-menu">' +
            '<a href="/profile" class="popover-item"><span class="popover-item-left">' + ICONS.person + '<span>Profile</span></span>' + prefsDotHtml + '</a>' +
            dashHtml +
            '<div class="popover-divider"></div>' +
            '<button type="button" class="popover-item is-danger" id="pop-btn-signout"><span class="popover-item-left">' + ICONS.logout + '<span>Sign Out</span></span></button>' +
          '</div>';
      }

      var loginBtn = document.getElementById('pop-btn-login');
      if (loginBtn) loginBtn.onclick = startDefaultDiscordLogin;
      var signoutBtn = document.getElementById('pop-btn-signout');
      if (signoutBtn) signoutBtn.onclick = performDefaultSignOut;

      popover.querySelectorAll('[data-pop-profile-tab]').forEach(function (link) {
        link.onclick = function (e) {
          if (typeof window.alnrSwitchProfileTab === 'function') {
            e.preventDefault();
            var t = link.getAttribute('data-pop-profile-tab');
            togglePopover(false);
            window.alnrSwitchProfileTab(t);
          }
        };
      });
    }

    popover.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    avatarBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      togglePopover();
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        togglePopover(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('open')) {
        togglePopover(false);
        avatarBtn.focus();
      }
    });

    window.alnrHeaderProfile = {
      setState: function (partial) {
        if (!partial || typeof partial !== 'object') return;
        if ('user' in partial) { state.user = partial.user; state.loaded = true; }
        if ('outdatedPrefs' in partial) state.outdatedPrefs = Boolean(partial.outdatedPrefs);
        if ('onSignOut' in partial) state.onSignOut = partial.onSignOut;
        if ('onLogin' in partial) state.onLogin = partial.onLogin;
        renderPopover();
      },
      open: function () { togglePopover(true); },
      close: function () { togglePopover(false); }
    };

    renderPopover();

    // On pages without signups.js (Home, Guides, Contact, Privacy), fetch session once silently
    var isSignupsOrProfile = Boolean(
      document.getElementById('runs-selection-container') ||
      (document.body && document.body.dataset && document.body.dataset.page === 'profile')
    );
    if (!isSignupsOrProfile && window.location.protocol !== 'file:') {
      fetch(API_URL + '/api/public/auth/me', { credentials: 'include' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (d && d.authenticated && d.user) {
            state.user = d.user;
            state.loaded = true;
            renderPopover();
          }
        })
        .catch(function () {});
    }
  })();

  // ── Site-Wide Header Live Streams Pill & Popover (Option C) ───────────────
  (function initHeaderLiveStreams() {
    var headerInner = document.querySelector('.site-header .header-inner');
    if (!headerInner || document.getElementById('header-live-wrap')) return;

    var cfg = window.ALNR_CONFIG || {};
    var API_URL = (typeof cfg.getApiUrl === 'function') ? cfg.getApiUrl(true) : (cfg.API_URL || 'https://api.alatenightreborn.com');

    var liveState = {
      active: false,
      active_event: '',
      active_events: [],
      streams: []
    };

    function detectContentBadges(eventsList, fallbackEvent) {
      var names = Array.isArray(eventsList) && eventsList.length ? eventsList : (fallbackEvent ? [fallbackEvent] : []);
      var seen = {};
      var badges = [];
      for (var i = 0; i < names.length; i++) {
        var raw = String(names[i] || '').trim();
        if (!raw) continue;
        var up = raw.toUpperCase();
        var match = null;
        if (/^\[?\s*FT\s*:?\s*B\b|\bFORKED\s+TOWER\s*:?\s*BLOOD\b|\bFTB\b/.test(up)) {
          match = { key: 'ftb', label: 'FT:B' };
        } else if (/^\[?\s*FT\s*:?\s*M\b|\bFORKED\s+TOWER\s*:?\s*MAGIC\b|\bFTM\b/.test(up)) {
          match = { key: 'ftm', label: 'FT:M' };
        } else if (/^\[?\s*(?:C|COD|CAR|CHAOTIC)\s*\]|\bCHAOTIC\b|\bCLOUD\s+OF\s+DARKNESS\b/.test(up)) {
          match = { key: 'cod', label: 'CHAOTIC' };
        } else if (/^\[?\s*BA\s*\]|\bBALDESION\s+ARSENAL\b/.test(up)) {
          match = { key: 'ba', label: 'BA' };
        } else if (/^\[?\s*DRS\s*\]|\bDELUBRUM\s+REGINAE\b/.test(up)) {
          match = { key: 'drs', label: 'DRS' };
        }
        if (match && !seen[match.key]) {
          seen[match.key] = true;
          badges.push(match);
        }
      }
      return badges;
    }

    function esc(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function safeHttpUrl(url) {
      var s = String(url || '').trim();
      return /^https?:\/\//i.test(s) ? s : 'https://www.twitch.tv';
    }

    function initialsFor(name) {
      var parts = String(name || 'S').trim().split(/\s+/).filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return (parts[0] || 'S').slice(0, 2).toUpperCase();
    }

    var wrap = document.createElement('div');
    wrap.className = 'header-live-wrap';
    wrap.id = 'header-live-wrap';

    var pillBtn = document.createElement('button');
    pillBtn.type = 'button';
    pillBtn.className = 'header-live-pill';
    pillBtn.id = 'header-live-pill';
    pillBtn.setAttribute('aria-haspopup', 'true');
    pillBtn.setAttribute('aria-expanded', 'false');
    pillBtn.setAttribute('aria-label', 'Live community streams');

    var popover = document.createElement('div');
    popover.className = 'header-live-popover';
    popover.id = 'header-live-popover';
    popover.setAttribute('role', 'region');
    popover.setAttribute('aria-label', 'Live Community Streams');

    wrap.appendChild(pillBtn);
    wrap.appendChild(popover);

    var liveAnchor = document.getElementById('header-search-wrap') || document.getElementById('header-search-btn') || headerInner.querySelector('.theme-menu-wrapper') || document.getElementById('theme-toggle') || document.getElementById('header-profile-wrap');
    if (liveAnchor && liveAnchor.parentNode === headerInner) {
      headerInner.insertBefore(wrap, liveAnchor);
    } else {
      headerInner.appendChild(wrap);
    }

    function toggleLivePopover(force) {
      var willOpen = typeof force === 'boolean' ? force : !wrap.classList.contains('open');
      if (willOpen && window.alnrHeaderProfile && typeof window.alnrHeaderProfile.close === 'function') {
        window.alnrHeaderProfile.close();
      }
      if (willOpen && window.alnrTheme && typeof window.alnrTheme.closeDropdown === 'function') {
        window.alnrTheme.closeDropdown();
      }
      wrap.classList.toggle('open', willOpen);
      pillBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    function renderLiveUI() {
      var streams = Array.isArray(liveState.streams) ? liveState.streams : [];
      if (!liveState.active || streams.length === 0) {
        toggleLivePopover(false);
        wrap.classList.remove('is-visible');
        return;
      }

      wrap.classList.add('is-visible');

      // Pill avatars (up to 3)
      var avHtml = streams.slice(0, 3).map(function (st) {
        var av = st.avatar_url ? safeHttpUrl(st.avatar_url) : '';
        if (av && /^https?:\/\//i.test(st.avatar_url || '')) {
          return '<img class="hdr-live-av" src="' + esc(av) + '" alt="" loading="lazy" decoding="async" />';
        }
        return '<span class="hdr-live-av hdr-live-av-fallback">' + esc(initialsFor(st.display_name)) + '</span>';
      }).join('');

      var countLabel = streams.length === 1 ? '1 Live' : (streams.length + ' Live');
      pillBtn.innerHTML =
        '<span class="hdr-live-dot" aria-hidden="true"></span>' +
        '<span class="hdr-live-av-stack" aria-hidden="true">' + avHtml + '</span>' +
        '<span class="hdr-live-label">' + esc(countLabel) + '</span>' +
        '<span class="hdr-live-caret" aria-hidden="true">&#9662;</span>';

      // Popover header + stream rows
      var cacheBust = Math.floor(Date.now() / 60000);
      var contentBadges = detectContentBadges(liveState.active_events, liveState.active_event);
      var badgesHtml = contentBadges.length
        ? '<div class="hdr-live-content-badges">' + contentBadges.map(function (b) {
            return '<span class="hdr-live-content-badge is-' + b.key + '">' + esc(b.label) + '</span>';
          }).join('') + '</div>'
        : '';

      var itemsHtml = streams.map(function (st) {
        var url = safeHttpUrl(st.url);
        var thumbSrc = st.thumbnail_url ? (st.thumbnail_url + '?t=' + cacheBust) : '';
        var avFallback = st.avatar_url && /^https?:\/\//i.test(st.avatar_url)
          ? '<img class="hdr-live-thumb-av" src="' + esc(st.avatar_url) + '" alt="" loading="lazy" />'
          : '<span class="hdr-live-thumb-init">' + esc(initialsFor(st.display_name)) + '</span>';

        var thumbInner = thumbSrc
          ? '<img class="hdr-live-thumb-img" src="' + esc(thumbSrc) + '" alt="' + esc(st.display_name) + ' live preview" loading="lazy" decoding="async" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'flex\';" />' +
            '<div class="hdr-live-thumb-fallback" style="display:none;">' + avFallback + '</div>'
          : '<div class="hdr-live-thumb-fallback">' + avFallback + '</div>';

        return (
          '<a class="hdr-live-item" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="hdr-live-thumb">' +
              thumbInner +
              '<span class="hdr-live-badge">LIVE</span>' +
            '</div>' +
            '<div class="hdr-live-info">' +
              '<div class="hdr-live-name">' + esc(st.display_name || 'Streamer') + '</div>' +
              '<div class="hdr-live-title">' + esc(st.title || 'FFXIV Stream') + '</div>' +
            '</div>' +
            '<span class="hdr-live-watch">Watch &#8599;</span>' +
          '</a>'
        );
      }).join('');

      popover.innerHTML =
        '<div class="hdr-live-pop-top">' +
          '<div class="hdr-live-pop-heading"><span class="hdr-live-dot" aria-hidden="true"></span><span>Live Community Streams</span></div>' +
          badgesHtml +
        '</div>' +
        '<div class="hdr-live-pop-list">' + itemsHtml + '</div>';
    }

    function fetchLiveStreams() {
      if (window.location.protocol === 'file:') return;
      fetch(API_URL + '/api/public/streams', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || typeof d !== 'object') return;
          liveState.active = Boolean(d.active);
          liveState.active_event = String(d.active_event || '');
          liveState.active_events = Array.isArray(d.active_events) ? d.active_events : [];
          liveState.streams = Array.isArray(d.streams) ? d.streams : [];
          renderLiveUI();
        })
        .catch(function () {});
    }

    popover.addEventListener('click', function (e) {
      e.stopPropagation();
    });

    pillBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleLivePopover();
    });

    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        toggleLivePopover(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('open')) {
        toggleLivePopover(false);
        pillBtn.focus();
      }
    });

    window.alnrHeaderLive = {
      refresh: fetchLiveStreams,
      open: function () { toggleLivePopover(true); },
      close: function () { toggleLivePopover(false); },
      setData: function (payload) {
        if (!payload || typeof payload !== 'object') return;
        liveState.active = Boolean(payload.active);
        liveState.active_event = String(payload.active_event || '');
        liveState.active_events = Array.isArray(payload.active_events) ? payload.active_events : [];
        liveState.streams = Array.isArray(payload.streams) ? payload.streams : [];
        renderLiveUI();
      }
    };

    if (window.__ALNR_MOCK_STREAMS) {
      window.alnrHeaderLive.setData(window.__ALNR_MOCK_STREAMS);
    } else {
      fetchLiveStreams();
      window.setInterval(function () {
        if (document.visibilityState === 'visible') {
          fetchLiveStreams();
        }
      }, 60000);
    }
  })();

  // ── Site-Wide Quick Search (Ctrl+K / '/') & Guide Prev/Next Shortcuts ───────
  (function initQuickSearchAndShortcuts() {
    var searchEntries = [
      { title: 'Home / Raid Guides', sub: 'Overview of all raids', href: '/', tag: 'Site', tagCls: '' },
      { title: 'Run Signups', sub: 'Sign up for upcoming community runs', href: '/signups', tag: 'Site', tagCls: '' },
      { title: 'My Profile', sub: 'Active signups, run stats, verification & preferences', href: '/profile', tag: 'Site', tagCls: '' },
      { title: 'Contact & Tickets', sub: 'Reach staff or open a Discord ticket', href: '/contact', tag: 'Site', tagCls: '' }
    ];

    var raidTagMap = {
      'nav-raid-ftb': { tag: 'FT:B', cls: 'ftb' },
      'nav-raid-ftm': { tag: 'FT:M', cls: 'ftm' },
      'nav-raid-cod': { tag: 'Chaotic', cls: 'chaotic' },
      'nav-raid-ba':  { tag: 'BA', cls: 'ba' }
    };

    var navRoot = document.getElementById('nav-panel');
    if (navRoot) {
      navRoot.querySelectorAll('.nav-raid-group').forEach(function (grp) {
        var meta = raidTagMap[grp.id] || { tag: 'Guide', cls: '' };
        var raidNameEl = grp.querySelector('.nav-raid-header > span');
        var raidName = raidNameEl ? raidNameEl.textContent.trim() : meta.tag;

        grp.querySelectorAll('.nav-section').forEach(function (sec) {
          var pageLink = sec.querySelector('.nav-page-link');
          if (!pageLink) return;
          var pageTitle = pageLink.textContent.trim();
          var pageHref = pageLink.getAttribute('href') || '';
          searchEntries.push({
            title: pageTitle,
            sub: raidName,
            href: pageHref,
            tag: meta.tag,
            tagCls: meta.cls
          });
          sec.querySelectorAll('.nav-sub-link').forEach(function (subLink) {
            var subTitle = subLink.textContent.trim();
            var subHref = subLink.getAttribute('href') || '';
            if (!subTitle || subTitle.toLowerCase() === 'overview') return;
            searchEntries.push({
              title: subTitle,
              sub: raidName + ' · ' + pageTitle,
              href: subHref,
              tag: meta.tag,
              tagCls: meta.cls
            });
          });
        });
      });
    }

    // Add slide-out inline Search bar into header (next to theme/profile controls)
    var headerInner = document.querySelector('.site-header .header-inner');
    var searchWrap = null;
    var searchBtn = null;
    var inlineInput = null;
    var inlineClose = null;
    var inlineResults = null;
    if (headerInner && !document.getElementById('header-search-wrap')) {
      searchWrap = document.createElement('div');
      searchWrap.id = 'header-search-wrap';
      searchWrap.className = 'header-search-wrap';
      searchWrap.innerHTML =
        '<div class="header-search-bar">' +
          '<button type="button" id="header-search-btn" class="header-search-btn" title="Search guides (Ctrl+K)" aria-label="Search guides" aria-expanded="false">' +
            '<span class="material-symbols-outlined" aria-hidden="true">search</span>' +
          '</button>' +
          '<input type="search" id="header-search-input" class="header-search-input" placeholder="Search guides..." autocomplete="off" aria-label="Search guides and mechanics" tabindex="-1" />' +
          '<button type="button" id="header-search-close" class="header-search-close" aria-label="Close search" tabindex="-1">' +
            '<span class="material-symbols-outlined" aria-hidden="true">close</span>' +
          '</button>' +
        '</div>' +
        '<div class="header-search-results" id="header-search-results" role="listbox" hidden></div>';
      var anchor = headerInner.querySelector('.theme-menu-wrapper') || document.getElementById('theme-toggle') || document.getElementById('nav-toggle');
      if (anchor && anchor.parentNode === headerInner) {
        headerInner.insertBefore(searchWrap, anchor);
      } else {
        headerInner.appendChild(searchWrap);
      }
      searchBtn = document.getElementById('header-search-btn');
      inlineInput = document.getElementById('header-search-input');
      inlineClose = document.getElementById('header-search-close');
      inlineResults = document.getElementById('header-search-results');
    }

    // Create Quick Search modal (Ctrl+K / Cmd+K / '/')
    var backdrop = document.createElement('div');
    backdrop.id = 'quick-search-backdrop';
    backdrop.className = 'quick-search-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Quick search guides and mechanics');
    backdrop.hidden = true;
    backdrop.innerHTML =
      '<div class="quick-search-dialog">' +
        '<div class="quick-search-input-row">' +
          '<span class="material-symbols-outlined" aria-hidden="true">search</span>' +
          '<input type="search" id="quick-search-input" class="quick-search-input" placeholder="Jump to a boss, mechanic, or page..." autocomplete="off" />' +
          '<button type="button" class="quick-search-esc" id="quick-search-esc">ESC</button>' +
        '</div>' +
        '<div class="quick-search-results" id="quick-search-results" role="listbox"></div>' +
      '</div>';
    document.body.appendChild(backdrop);

    var inputEl = document.getElementById('quick-search-input');
    var resultsEl = document.getElementById('quick-search-results');
    var escBtn = document.getElementById('quick-search-esc');
    var activeIdx = 0;
    var currentMatches = [];
    var inlineActiveIdx = 0;
    var inlineMatches = [];
    var prevFocus = null;

    function escSearch(v) {
      return String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function querySearchEntries(query, maxItems) {
      var q = String(query || '').trim().toLowerCase();
      var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      if (!tokens.length) return null;
      return searchEntries.filter(function (item) {
        var hay = (item.title + ' ' + item.sub + ' ' + item.tag).toLowerCase();
        return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      }).slice(0, maxItems || 18);
    }

    function buildResultsHtml(matches) {
      if (!matches.length) {
        return '<div class="quick-search-empty">No matching guides or mechanics found.</div>';
      }
      return matches.map(function (item, idx) {
        return (
          '<a href="' + escSearch(item.href) + '" class="quick-search-item' + (idx === 0 ? ' is-active' : '') + '" data-qs-idx="' + idx + '" role="option">' +
            '<div style="min-width:0;">' +
              '<div class="quick-search-item-title">' + escSearch(item.title) + '</div>' +
              '<div class="quick-search-item-sub">' + escSearch(item.sub) + '</div>' +
            '</div>' +
            '<span class="quick-search-tag ' + escSearch(item.tagCls) + '">' + escSearch(item.tag) + '</span>' +
          '</a>'
        );
      }).join('');
    }

    function renderResults(query) {
      var matches = querySearchEntries(query, 18);
      if (matches === null) {
        currentMatches = [];
        activeIdx = 0;
        resultsEl.innerHTML = '';
        resultsEl.hidden = true;
        return;
      }
      currentMatches = matches;
      activeIdx = 0;
      resultsEl.hidden = false;
      resultsEl.innerHTML = buildResultsHtml(currentMatches);
    }

    function renderInlineResults(query) {
      if (!inlineResults) return;
      var matches = querySearchEntries(query, 12);
      if (matches === null) {
        inlineMatches = [];
        inlineActiveIdx = 0;
        inlineResults.innerHTML = '';
        inlineResults.hidden = true;
        return;
      }
      inlineMatches = matches;
      inlineActiveIdx = 0;
      inlineResults.hidden = false;
      inlineResults.innerHTML = buildResultsHtml(inlineMatches);
    }

    function updateActiveItemIn(container, idx) {
      if (!container) return;
      var links = container.querySelectorAll('.quick-search-item');
      links.forEach(function (el, i) {
        var isOn = i === idx;
        el.classList.toggle('is-active', isOn);
        if (isOn) el.scrollIntoView({ block: 'nearest' });
      });
    }

    function openInlineSearch() {
      if (!searchWrap || !inlineInput) return;
      if (window.alnrHeaderProfile && typeof window.alnrHeaderProfile.close === 'function') {
        window.alnrHeaderProfile.close();
      }
      if (window.alnrTheme && typeof window.alnrTheme.closeDropdown === 'function') {
        window.alnrTheme.closeDropdown();
      }
      searchWrap.classList.add('is-open');
      if (searchBtn) searchBtn.setAttribute('aria-expanded', 'true');
      inlineInput.tabIndex = 0;
      if (inlineClose) inlineClose.tabIndex = 0;
      renderInlineResults(inlineInput.value);
      setTimeout(function () { inlineInput.focus(); }, 40);
    }

    function closeInlineSearch(restoreFocus) {
      if (!searchWrap || !searchWrap.classList.contains('is-open')) return;
      searchWrap.classList.remove('is-open');
      if (searchBtn) searchBtn.setAttribute('aria-expanded', 'false');
      if (inlineInput) {
        inlineInput.value = '';
        inlineInput.tabIndex = -1;
      }
      if (inlineClose) inlineClose.tabIndex = -1;
      if (inlineResults) {
        inlineResults.innerHTML = '';
        inlineResults.hidden = true;
      }
      inlineMatches = [];
      inlineActiveIdx = 0;
      if (restoreFocus && searchBtn) searchBtn.focus();
    }

    function openSearch() {
      closeInlineSearch(false);
      prevFocus = document.activeElement;
      backdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      inputEl.value = '';
      renderResults('');
      setTimeout(function () { inputEl.focus(); }, 10);
    }

    function closeSearch() {
      if (backdrop.hidden) return;
      backdrop.hidden = true;
      document.body.style.overflow = '';
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
      prevFocus = null;
    }

    if (searchBtn) {
      searchBtn.addEventListener('click', function () {
        if (searchWrap && searchWrap.classList.contains('is-open')) {
          if (inlineInput && inlineInput.value.trim()) {
            inlineInput.focus();
          } else {
            closeInlineSearch(false);
          }
        } else {
          openInlineSearch();
        }
      });
    }
    if (inlineClose) {
      inlineClose.addEventListener('click', function () {
        closeInlineSearch(true);
      });
    }
    if (inlineInput) {
      inlineInput.addEventListener('input', function () {
        renderInlineResults(inlineInput.value);
      });
      inlineInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (inlineMatches.length) {
            inlineActiveIdx = (inlineActiveIdx + 1) % inlineMatches.length;
            updateActiveItemIn(inlineResults, inlineActiveIdx);
          }
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          if (inlineMatches.length) {
            inlineActiveIdx = (inlineActiveIdx - 1 + inlineMatches.length) % inlineMatches.length;
            updateActiveItemIn(inlineResults, inlineActiveIdx);
          }
        } else if (ev.key === 'Enter') {
          var chosen = inlineMatches[inlineActiveIdx];
          if (chosen && chosen.href) {
            ev.preventDefault();
            closeInlineSearch(false);
            window.location.href = chosen.href;
          }
        } else if (ev.key === 'Escape') {
          ev.preventDefault();
          closeInlineSearch(true);
        }
      });
    }
    document.addEventListener('click', function (ev) {
      if (searchWrap && searchWrap.classList.contains('is-open') && !searchWrap.contains(ev.target)) {
        closeInlineSearch(false);
      }
    });

    if (escBtn) escBtn.addEventListener('click', closeSearch);
    backdrop.addEventListener('click', function (ev) {
      if (ev.target === backdrop) closeSearch();
    });
    inputEl.addEventListener('input', function () {
      renderResults(inputEl.value);
    });
    inputEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx + 1) % currentMatches.length;
          updateActiveItemIn(resultsEl, activeIdx);
        }
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
          updateActiveItemIn(resultsEl, activeIdx);
        }
      } else if (ev.key === 'Enter') {
        var chosen = currentMatches[activeIdx];
        if (chosen && chosen.href) {
          ev.preventDefault();
          closeSearch();
          window.location.href = chosen.href;
        }
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeSearch();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        if (backdrop.hidden) openSearch();
        else closeSearch();
        return;
      }
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      var isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable);
      if (isTyping || !backdrop.hidden) return;

      if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        ev.preventDefault();
        openInlineSearch();
        return;
      }

      // Guide Prev / Next keyboard shortcuts when no modal/lightbox is open
      var lb = document.getElementById('lightbox');
      if (lb && lb.classList.contains('active')) return;
      if (ev.key === 'ArrowLeft' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var prevLink = document.querySelector('.section-nav a.nav-prev');
        if (prevLink && prevLink.href) window.location.href = prevLink.href;
      } else if (ev.key === 'ArrowRight' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var nextLink = document.querySelector('.section-nav a.nav-next');
        if (nextLink && nextLink.href) window.location.href = nextLink.href;
      }
    });
  })();
})();
