/* Commentary & Study Notes Repository
 * Source transparency:
 *  - jfb: Curated concise exegetical summaries modeled on the public-domain Jamieson-Fausset-Brown Commentary.
 *  - matthewHenry: Curated devotional/pastoral exposition summaries modeled on the public-domain Matthew Henry Commentary.
 *  - macarthur: Copyright-safe ORIGINAL expository synthesis (John MacArthur's published commentary is copyrighted;
 *               no verbatim copyrighted text is bundled. Import your own licensed excerpts in Settings).
 *  - expositors: Copyright-safe ORIGINAL literary & theological synthesis (Zondervan's Expositor's Bible Commentary
 *                is copyrighted; the 1887-1905 Expositor's Bible is public domain. Import licensed notes in Settings).
 */
window.COMMENTARY_META = {
  jfb: {
    id: 'jfb',
    name: 'JFB Commentary',
    fullName: 'Jamieson-Fausset-Brown Commentary',
    status: 'Public Domain (Curated Exegetical Summaries)',
    licenseType: 'public-domain',
    description: 'Concise, critical, and explanatory notes emphasizing historical context, grammar, and Scripture-interpreting-Scripture cross-references.'
  },
  matthewHenry: {
    id: 'matthewHenry',
    name: 'Matthew Henry',
    fullName: 'Matthew Henry Commentary on the Whole Bible',
    status: 'Public Domain (Curated Pastoral Summaries)',
    licenseType: 'public-domain',
    description: 'Warm, practical, devotional expositions drawing out spiritual nourishment, heart examination, and prayerful application.'
  },
  macarthur: {
    id: 'macarthur',
    name: 'MacArthur Study Slot',
    fullName: 'MacArthur Commentary (Original Synthesis / Licensed Import)',
    status: 'Copyrighted — Original Expository Notes + Import Slot',
    licenseType: 'licensed-slot',
    description: 'John MacArthur’s published commentary is copyrighted and not bundled. This panel offers original grammatical-historical expository notes and lets you import your own licensed notes locally.'
  },
  expositors: {
    id: 'expositors',
    name: 'Expositor’s Series',
    fullName: 'Expositor’s Bible Commentary (Original Synthesis / Licensed Import)',
    status: 'Copyrighted — Original Literary Notes + Import Slot',
    licenseType: 'licensed-slot',
    description: 'The modern Expositor’s Bible Commentary (Zondervan) is copyrighted and not bundled. This panel provides original literary-structural and theological study notes, plus an import slot for licensed text.'
  },
  adamClarke: {
    id: 'adamClarke',
    name: 'Adam Clarke',
    fullName: 'Adam Clarke’s Commentary & Critical Notes',
    status: 'Public Domain (Full Edition via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Classic scholarly commentary celebrated for Hebrew/Greek linguistic insights, ancient Near Eastern background, and devotional warmth.'
  },
  johnGill: {
    id: 'johnGill',
    name: 'John Gill',
    fullName: 'John Gill’s Exposition of the Entire Bible',
    status: 'Public Domain (Full Edition via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Exhaustive verse-by-verse and phrase-by-phrase exposition noted for deep rabbinic, historical, and doctrinal thoroughness.'
  },
  johnCalvin: {
    id: 'johnCalvin',
    name: 'John Calvin',
    fullName: 'John Calvin’s Commentaries',
    status: 'Public Domain (Full Edition via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Landmark Reformation exposition prized for clarity, brevity, grammatical-historical rigor, and pastoral focus on Christ.'
  },
  keilDelitzsch: {
    id: 'keilDelitzsch',
    name: 'Keil & Delitzsch',
    fullName: 'Keil & Delitzsch Old Testament Commentary',
    status: 'Public Domain — Old Testament (via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Renowned 19th-century Hebrew-philological and theological commentary covering the Old Testament.'
  },
  barnes: {
    id: 'barnes',
    name: 'Barnes’ NT Notes',
    fullName: 'Albert Barnes’ Notes on the New Testament',
    status: 'Public Domain — New Testament (via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Clear, accessible, practical verse-by-verse New Testament commentary written for pastors, teachers, and everyday Bible readers.'
  },
  scofield: {
    id: 'scofield',
    name: 'Scofield (1917)',
    fullName: 'Scofield Reference Notes (1917 Edition)',
    status: 'Public Domain (Full Edition via HelloAO API)',
    licenseType: 'public-domain',
    description: 'Classic 1917 public-domain reference study notes featuring concise outlines, thematic summaries, and dispensational cross-references.'
  },
  tsk: {
    id: 'tsk',
    name: 'TSK',
    fullName: 'Treasury of Scripture Knowledge (TSK)',
    status: 'Public Domain (Full Edition via HelloAO API)',
    licenseType: 'public-domain',
    description: 'The classic exhaustive Scripture-interpreting-Scripture cross-reference treasury organized verse by verse.'
  }
};

window.COMMENTARIES = {
  "gen:1": {
    jfb: {
      overview: "Genesis 1 establishes absolute monotheism against ancient Near Eastern myths: the one transcendent God creates time, space, and matter by sovereign command ('bara' — create).",
      notes: {
        "1": "'In the beginning' marks the absolute origin of the created cosmos. 'God' (Elohim, plural of majesty) governs a singular verb, signaling majesty and unity.",
        "2": "'Without form and void' (tohu wa-bohu) depicts unshaped, uninhabited matter poised for God's ordering work; the Spirit hovers attentively over the waters.",
        "3": "God speaks and light appears immediately—creation by authoritative divine fiat precedes even the solar luminaries named on day four.",
        "26-27": "Humanity is the crown of creation, bearing the imago Dei (image of God)—rational, moral, relational, and stewardly."
      }
    },
    matthewHenry: {
      overview: "The opening chapter invites humble reverence before the Creator. Every creature bears witness to God's wisdom, power, and goodness, teaching us to honor Him as the source of our being.",
      notes: {
        "1": "We have a good beginning when we begin with God. Before anything else existed, God was, all-sufficient and eternal.",
        "3": "Where God's Spirit moves upon a dark and disordered soul, His first word is 'Let there be light'—true spiritual renewal begins with illumination.",
        "27": "Made in God's image, humanity is dignified above every earthly creature, calling us to live for the glory of the One we resemble.",
        "31": "God's verdict 'very good' affirms that all He fashions is harmonious and wholesome; sin alone introduces discord."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Genesis 1 serves as the theological foundation for the entire canon—sovereignty, design, human dignity, and accountability flow directly from God as Creator.",
      notes: {
        "1": "Doctrine of creation ex nihilo refutes materialism, pantheism, and dualism. Cross-reference John 1:1–3 and Colossians 1:16–17.",
        "26-28": "Male and female equally bear God's image with complementary stewardship. This passage anchors biblical ethics on human worth.",
        "31": "The refrain 'it was good' culminates in 'very good,' underscoring the perfection of God's original design prior to Genesis 3."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Notice the stately poetic symmetry—Days 1–3 form realms (light/dark, sky/sea, land/plants), and Days 4–6 fill them (luminaries, birds/fish, animals/humans).",
      notes: {
        "1-3": "The prologue (v. 1) frames the entire creation week. The narrator deliberately demythologizes sun, moon, and sea by presenting them as obedient servants of God.",
        "26-27": "The three-line poetic stanza at v. 27 breaks the prose rhythm to highlight humanity as the royal representative of God in the cosmic temple."
      }
    }
  },
  "psa:1": {
    jfb: {
      overview: "Psalm 1 is the gateway to the entire Psalter, contrasting two paths, two character types, and two eternal destinies using vivid botanical imagery.",
      notes: {
        "1": "A threefold progression marks spiritual decline: walking in counsel, standing in the way, sitting in the seat of the scornful.",
        "2": "'Meditate' (hagah) implies murmuring or reciting softly—active, affectionate chewing on Scripture day and night.",
        "3": "Transplanted (not wild) trees beside irrigation channels stay lush and yield fruit in season.",
        "4": "Chaff is rootless, weightless, and useless—driven off in the winnowing breeze of judgment."
      }
    },
    matthewHenry: {
      overview: "True happiness belongs not to those praised by the world, but to those whose hearts delight in God's Word and whose lives are rooted in faithful obedience.",
      notes: {
        "1": "Keep a tender conscience regarding company and counsel; drifting begins casually before settling into cynicism.",
        "2": "Love for God's law turns duty into delight. Scripture is not merely a book to glance at on Sunday, but daily nourishment.",
        "6": "The LORD 'knows' the righteous with affectionate approval and guiding care, while the path of rebellion crumbles."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Psalm 1 establishes the hermeneutic of wisdom—spiritual flourishing is never accidental; it results from rejecting worldly folly and saturating the mind in Scripture.",
      notes: {
        "1-2": "Notice the contrast between negative separation (v. 1) and positive saturation (v. 2). Holiness requires both saying no and delighting deeply in truth.",
        "3": "Durability ('leaf shall not wither') and productivity ('fruit in his season') flow from deep roots. Cross-reference Jeremiah 17:7–8 and John 15:5."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Functioning as a Torah-wisdom preface to the Psalter, Psalm 1 uses antithetic parallelism (blessed vs. ungodly; planted tree vs. wind-blown chaff) to invite readers to pray the Psalms as Scripture.",
      notes: {
        "1-6": "Structurally symmetrical: vv. 1–3 celebrate the righteous, vv. 4–5 expose the fragile fate of the wicked, and v. 6 provides the decisive theological verdict."
      }
    }
  },
  "psa:23": {
    jfb: {
      overview: "David, once a shepherd himself, writes a timeless confession of covenant trust. Halfway through (v. 4), the pronoun shifts from third person ('He') to intimate second person ('Thou').",
      notes: {
        "1": "Because Yahweh is Shepherd, the sheep lack nothing truly necessary ('I shall not want').",
        "2": "Resting in lush meadows by gentle streams depicts unhurried nourishment and peace, free from predator fear.",
        "4": "The 'rod' (club) defends against wolves; the 'staff' (crook) guides and rescues sheep from ravines.",
        "5": "Ancient hospitality honored guests with banquet, oil, and overflowing cup—safety even amid watching foes."
      }
    },
    matthewHenry: {
      overview: "This Psalm is the comfort of believers across every valley. If the LORD is our Shepherd, our souls are safe, our wants are supplied, and our future is secure in His house.",
      notes: {
        "1": "What a rich little word is 'my'—the sweetness lies not merely in knowing God is a Shepherd, but that He is my Shepherd.",
        "3": "When we stray, He brings us back; when we grow faint, He revives our spirits and directs us for His own name's honor.",
        "4": "It is only the shadow of death, not the substance—a shadow cannot harm us without a light behind it. His presence banishes dread.",
        "6": "Goodness supplies us; mercy forgives us. Together they pursue us like loyal attendants all the way home."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Psalm 23 unpacks four roles of God—Shepherd (vv. 1–3), Protector in darkness (v. 4), Gracious Host (v. 5), and Eternal Dwelling (v. 6)—fulfilled supremely by Christ in John 10:11.",
      notes: {
        "1": "The phrase 'for his name's sake' (v. 3) guarantees that God's care rests on His unwavering covenant faithfulness, not human performance.",
        "6": "'Follow' (radaph) literally means 'pursue'—God's covenant mercy actively chases His sheep through every season."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Built on two governing metaphors—Shepherd (vv. 1–4) and Banquet Host (vv. 5–6)—this confidence psalm moves from pasture to valley to sanctuary.",
      notes: {
        "4": "The shift from 'He' to 'You' sits at the structural center of the psalm, dramatizing that suffering deepens intimacy with God rather than severing it."
      }
    }
  },
  "psa:46": {
    jfb: {
      overview: "A jubilant Zion hymn (perhaps recalling Jerusalem's deliverance under Hezekiah) celebrating God as immovable refuge when creation and nations convulse.",
      notes: {
        "1": "'A very present help'—literally 'a help abundantly found,' proven reliable in crisis.",
        "10": "'Be still' (raphah) means 'let go,' 'cease striving,' addressed both to warring nations and anxious hearts."
      }
    },
    matthewHenry: {
      overview: "When the earth shakes beneath our feet, the soul anchored in God rests calm and unshaken. Our peace depends not on outward stability, but on God's abiding presence.",
      notes: {
        "1": "God is not a distant shelter we must travel miles to reach; He is present right in the midst of trouble.",
        "10": "Quiet trust yields the floor to God. Let anxious striving cease so the soul may know His sovereignty."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Three stanzas marked by 'Selah' elevate believers from chaotic fear (vv. 1–3) to river-fed calm (vv. 4–7) to global exaltation of the LORD of hosts (vv. 8–11).",
      notes: {
        "1-2": "Notice the theological deduction: 'God is our refuge... Therefore will not we fear.' Courage flows from who God is, not what circumstances look like."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Ancient Near Eastern imagery of chaotic seas and toppling mountains meets the quiet refrain, 'The LORD of hosts is with us'—anticipating Immanuel in the Gospels.",
      notes: {
        "10": "The imperative 'Be still' interrupts the noise of human empires, summoning all hearers to recognize God's uncontested reign."
      }
    }
  },
  "pro:3": {
    jfb: {
      overview: "A father's urgent counsel to choose wholehearted reliance on Yahweh rather than self-reliant cleverness.",
      notes: {
        "5": "'Lean not' pictures resting one's full weight on a fragile reed; human insight alone cannot sustain life's burdens.",
        "6": "'Acknowledge' (yada) means to know and honor God personally in every decision, promising leveled, unobstructed paths."
      }
    },
    matthewHenry: {
      overview: "Those who put themselves wholly under God's guidance find wisdom, peace, and steady footing even when the road ahead feels hidden.",
      notes: {
        "5-6": "We must reserve nothing back from trusting God. When we commit every turn to Him, He undertakes to guide us safely through.",
        "11-12": "Discipline is not a sign of God's anger, but the proof of a Father's tender love shaping His child."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Biblical trust is not passive optimism; it is active obedience grounded in reverence ('fear the LORD') and rejection of autonomous pride.",
      notes: {
        "5-7": "Compare self-trust ('wise in thine own eyes') with humble submission. God directs steps in line with His Word."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Paired commands and promises structure Proverbs 3:1–12 in didactic wisdom style, linking interior posture (heart trust, humility) with covenant blessing.",
      notes: {
        "5-6": "The totalizing phrase 'in all thy ways' leaves no secular corner exempt from God's loving lordship."
      }
    }
  },
  "isa:40": {
    jfb: {
      overview: "Opening the 'Book of Consolation' (chs. 40–66), Isaiah addresses a weary generation with the incomparable majesty and tenderness of the Creator-Shepherd.",
      notes: {
        "8": "Unlike mortal glory that withers like desert wildflowers, God's spoken decree endures forever.",
        "31": "'Wait upon' (qavah) suggests intertwining strands into a strong cord—hopeful, persevering reliance that exchanges human exhaustion for divine stamina."
      }
    },
    matthewHenry: {
      overview: "God commands His messengers to speak comfort to broken hearts. Even when human strength collapses, those who wait patiently upon the everlasting God find fresh wings.",
      notes: {
        "29-31": "We have no strength of our own, yet Christ is strong enough for our weakest hour. Walking steadily without fainting is often a greater miracle than soaring."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Isaiah grounds comfort not in flattering words about humanity, but in the unrivaled character of God—eternal, unwearying, infinitely wise, and generously empowering.",
      notes: {
        "31": "Three stages—soaring (crisis moments), running (urgent demands), walking (daily faithfulness)—show grace tailored to every pace of life."
      }
    },
    expositors: {
      overview: "Original literary synthesis: The chapter shifts from heavenly courtroom announcement (vv. 1–11) to rhetorical hymn on God's transcendence (vv. 12–26) to pastoral reassurance (vv. 27–31).",
      notes: {
        "8": "1 Peter 1:24–25 echoes this verse to anchor the permanence of the gospel message."
      }
    }
  },
  "isa:41": {
    jfb: {
      overview: "Addressed to exiled Israel feeling small and forgotten, Isaiah stacks five covenant assurances around a single comforting command: 'Fear thou not.'",
      notes: {
        "10": "Every promise addresses a distinct anxiety: loneliness ('I am with thee'), panic ('I am thy God'), weakness ('strengthen'), helplessness ('help'), falling ('uphold')."
      }
    },
    matthewHenry: {
      overview: "Whatever dismay strikes the heart, God's presence is our antidote. He does not leave His children to climb alone; He takes them firmly by the right hand.",
      notes: {
        "10": "Where God is with us as our God, we have every reason for quiet courage regardless of surrounding storms."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Fear is answered not with positive thinking, but with theology—who God is (presence, covenant relation) and what God actively promises to do.",
      notes: {
        "10-13": "The image of a father grasping a child's right hand (v. 13) illustrates protective intimacy and unshakeable security."
      }
    },
    expositors: {
      overview: "Original literary synthesis: In form-critical terms, this is a classic 'salvation oracle' spoken to calm a trembling community, pairing 'Do not fear' with the 'I am' self-declaration.",
      notes: {
        "10": "The triad of verbs (strengthen, help, uphold) rises in intensity from inward fortification to outward rescue."
      }
    }
  },
  "isa:53": {
    jfb: {
      overview: "The fourth Servant Song unfolds the mystery of substitutionary atonement: the Messiah bears the sin and sorrow of His people to secure their peace and healing.",
      notes: {
        "5": "'Wounded' (pierced) and 'bruised' (crushed) highlight physical and judicial agony borne in our place; 'peace' (shalom) signifies restored wholeness with God.",
        "6": "Notice the inclusio framing the verse with 'all'—every sinner strays like sheep, and every iniquity is placed on the Servant."
      }
    },
    matthewHenry: {
      overview: "Here is the very heart of the gospel in the Old Testament. Our sins were the bitter thorns and heavy burden Christ carried; His stripes are our spiritual cure.",
      notes: {
        "5": "He paid the debt we owed so we might enjoy the peace He purchased. Looking upon the suffering Savior breaks proud hearts and heals wounded consciences.",
        "6": "Each of us wanders in our own chosen path, yet God's mercy gathers every wandering heart into Christ's redeeming work."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Isaiah 53 is the theological summit of penal substitutionary atonement in the Hebrew Bible, cited repeatedly by New Testament authors to explain the cross.",
      notes: {
        "4-6": "Cross-reference 1 Peter 2:24–25 and 2 Corinthians 5:21. 'Healing' encompasses ultimate spiritual restoration from sin, culminating in final resurrection."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Positioned at the climax of the Servant Songs, the collective 'we' confesses its tragic misjudgment ('we esteemed him stricken') before rejoicing in vicarious redemption.",
      notes: {
        "3-6": "Dramatic reversal drives the stanza: the despised outsider turns out to be the divine healer."
      }
    }
  },
  "mat:5": {
    jfb: {
      overview: "The Sermon on the Mount opens with the manifesto of the Kingdom—eight paradoxical blessings describing the character of true citizens of heaven.",
      notes: {
        "3": "'Poor in spirit' denotes humble recognition of utter spiritual bankruptcy apart from God's grace.",
        "13-14": "Salt preserves against moral decay; light disperses darkness. Both emphasize distinct influence, not withdrawal.",
        "44": "Enemy-love reflects the very character of the Father who sends sun and rain generously."
      }
    },
    matthewHenry: {
      overview: "Christ corrects the world's false measure of happiness. Those the world calls lowly and mournful are richly blessed when their hearts belong to God's kingdom.",
      notes: {
        "3": "Poverty of spirit is the doorway to every other grace; the empty hand alone is ready to receive heaven's gift.",
        "16": "Good works are meant to be visible, yet never as a spotlight on ourselves—always pointing eyes upward to glorify our Father."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: The Beatitudes form a logical ladder of conversion and sanctification—humility, sorrow over sin, meekness, hunger for righteousness, mercy, purity, peacemaking.",
      notes: {
        "3-9": "Each Beatitude carries both a present reality and a future eschatological consummation. True disciples stand counter-culturally distinct."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Framed by an inclusio ('for theirs is the kingdom of heaven' in vv. 3 and 10), Matthew presents Jesus as the authoritative new Moses speaking kingdom ethics from a hillside.",
      notes: {
        "13-16": "Discipleship is simultaneously inward (character) and public (salt and light testimony)."
      }
    }
  },
  "mat:6": {
    jfb: {
      overview: "Jesus trains disciples in secret devotion—giving, prayer, and fasting—culminating in the cure for anxious living: reordering priorities around God's kingdom.",
      notes: {
        "9": "'Our Father' combines intimate filial warmth with corporate fellowship—we pray as part of a spiritual family.",
        "33": "Seeking the Kingdom 'first' means making God's reign and righteousness the organizing compass of every ambition."
      }
    },
    matthewHenry: {
      overview: "Earthly worry accomplishes nothing except tormenting the soul. Let us bring today's needs to our Father in prayer and trust tomorrow to His loving care.",
      notes: {
        "12-14": "Forgiven people must be forgiving people; harboring bitterness blocks the joyful experience of God's mercy.",
        "34": "Sufficient for each day is its own trial—why borrow tomorrow's grief and carry two days' burdens at once?"
      }
    },
    macarthur: {
      overview: "Original expository synthesis: The Lord's Prayer models God-centered praying: His name, His kingdom, and His will precede our bread, forgiveness, and protection.",
      notes: {
        "21-34": "Anxiety stems from divided allegiance. Placing our treasure and trust in God's Kingdom dismantles worry."
      }
    },
    expositors: {
      overview: "Original literary synthesis: The centerpiece of the Sermon on the Mount pivots around the prayer pattern (vv. 9–13), contrasting ostentatious piety with trusting dependence on the seeing Father.",
      notes: {
        "33": "The imperative 'seek first' uses a continuous present tense—an ongoing lifestyle of kingdom priority."
      }
    }
  },
  "jhn:1": {
    jfb: {
      overview: "John's sublime Prologue reveals the eternal identity of Jesus as the divine Logos—fully God, eternally with God, Creator, Life, Light, and incarnate Word.",
      notes: {
        "1": "'In the beginning was' (en, imperfect) denotes eternal pre-existence before creation began—contrasting sharply with 'came into being' in v. 3.",
        "14": "'Dwelt' (eskenosen) literally means 'pitched His tent / tabernacled'—God's glory now dwells personally in Christ."
      }
    },
    matthewHenry: {
      overview: "The mystery of the Word made flesh is the foundation of all Christian hope. In Christ, God comes near—not shrouded in unapproachable thunder, but full of grace and truth.",
      notes: {
        "5": "Though darkness resists the light, it can never extinguish or overcome it.",
        "16": "Christ's fullness is an inexhaustible fountain; grace pours upon grace like waves arriving one after another."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: John 1:1–18 offers the highest Christology in Scripture: eternity, personality, deity, creative agency, incarnation, and exclusive revelation of the Father.",
      notes: {
        "1": "Absence of the article before the second 'theos' emphasizes the quality/essence of deity while preserving distinction of persons.",
        "12": "Saving faith is receiving Christ personally—not merely intellectual assent—yielding the legal right to become God's child."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Echoing Genesis 1:1 ('In the beginning'), John frames the entire Gospel as a new creation narrative centered on the incarnate Word.",
      notes: {
        "14-16": "The covenant pair 'grace and truth' translates the Hebrew hesed we-emet (steadfast love and faithfulness) from Exodus 34:6."
      }
    }
  },
  "jhn:3": {
    jfb: {
      overview: "Nighttime dialogue with Nicodemus reveals that entry into God's kingdom requires supernatural rebirth from above, made possible by the Father's sacrificial love.",
      notes: {
        "3": "'Again' (anothen) carries dual meaning: both 'afresh' and 'from above'—a new birth authored by the Spirit.",
        "16": "'So' indicates both the intensity and the manner of God's love—costly, redeeming, offered to 'whosoever.'"
      }
    },
    matthewHenry: {
      overview: "Here is the whole gospel in a single sentence (v. 16). Moral reformation cannot replace a new heart; yet God loved a fallen world enough to give His very best to save it.",
      notes: {
        "16-17": "Christ came not with a sword to condemn, but with open arms of salvation. Perishing stems from rejecting the offered cure."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Regeneration is monergistic—the Spirit awakens dead hearts just as wind blows freely—calling sinners to look in believing trust to the lifted-up Son.",
      notes: {
        "16": "The verb 'believeth' is a present participle indicating ongoing, surrendered faith rather than momentary sentiment."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Like much of John, the conversation unfolds through misunderstanding and heavenly elevation: earthly birth vs. birth from above, bronze serpent vs. lifted-up Son.",
      notes: {
        "16-17": "Love is the originating cause of the atonement; eternal life is its intended purpose."
      }
    }
  },
  "jhn:10": {
    jfb: {
      overview: "Contrasting hirelings and thieves with the Good Shepherd, Jesus declares His voluntary sacrifice and the unbreakable security of His flock.",
      notes: {
        "11": "'Good' (kalos) means noble, exemplary, worthy of absolute trust—laying down His life deliberately, not losing it by accident.",
        "28": "Sheep are held securely in the Son's hand and (v. 29) the Father's hand—a double grip of eternal preservation."
      }
    },
    matthewHenry: {
      overview: "No shepherd ever loved his flock as Christ loves His own. He knows every name, hears every cry, defends against every foe, and gave His life so we might thrive abundantly.",
      notes: {
        "10": "Christ brings not merely survival, but fullness of joy, purpose, and peace overflowing into eternity.",
        "27": "Two marks distinguish Christ's true sheep: they listen to His voice in Scripture, and they follow in obedience."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: John 10 grounds eternal security in Christ's covenant promise, atonement, and divine sovereignty ('shall never perish' uses a strong double negative in Greek).",
      notes: {
        "11, 27-28": "Substitutionary care: the Shepherd dies for the sheep specifically so the sheep may live securely forever."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Resonating against Ezekiel 34's rebuke of false shepherds, Jesus steps forward as Yahweh Himself come to gather, feed, and rescue the scattered flock.",
      notes: {
        "10-11": "Abundant life is defined by knowing the Shepherd rather than material accumulation."
      }
    }
  },
  "jhn:14": {
    jfb: {
      overview: "Spoken in the shadow of the cross inside the Upper Room, Jesus steadies stunned disciples with promises of heaven's home, the Helper's presence, and unshakeable peace.",
      notes: {
        "6": "Three exclusive claims answer three needs: Way (lostness), Truth (deception), Life (spiritual death).",
        "27": "Unlike the world's fragile wish for peace, Christ bequeaths real, lasting wholeness of soul."
      }
    },
    matthewHenry: {
      overview: "When our hearts tremble over loss or uncertainty, faith in Christ is the sovereign remedy. The peace He leaves is a legacy no storm can confiscate.",
      notes: {
        "1": "Faith settles the troubled spirit by looking beyond present sorrow to the Father's house and Christ's faithfulness.",
        "27": "Let us guard the peace Christ gives; anxious dread has no rightful throne where the Prince of Peace reigns."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: John 14:6 stands as one of Scripture's clearest declarations of Christ's exclusivity—He does not merely point to truth; He embodies it.",
      notes: {
        "16": "'Another Comforter' (allos parakletos) means another Helper of the exact same divine essence—the Holy Spirit."
      }
    },
    expositors: {
      overview: "Original literary synthesis: The Farewell Discourse begins with pastoral reassurance framed by the inclusio 'Let not your heart be troubled' (vv. 1 and 27).",
      notes: {
        "1-27": "The presence of the Spirit bridges the physical departure of Jesus and His final return."
      }
    }
  },
  "rom:8": {
    jfb: {
      overview: "Often hailed as the Mount Everest of the Bible, Romans 8 marches from 'no condemnation' (v. 1) through present groaning to 'no separation' (v. 39).",
      notes: {
        "1": "Because Christ bore condemnation in full, believers face zero judicial sentence before God.",
        "28": "Notice 'work together'—individual threads of suffering may appear bitter, yet God weaves the tapestry for ultimate conformity to Christ.",
        "37": "'More than conquerors' (hypernikomen) means overwhelming victory through the One who loved us."
      }
    },
    matthewHenry: {
      overview: "Every privilege in Romans 8 belongs to those in Christ. Afflictions cannot cancel God's love, nor can weakness silence the Spirit's intercession.",
      notes: {
        "28": "All providences—even dark and confusing chapters—conspire under God's wise hand for the believer's everlasting good.",
        "38-39": "Neither life's allurements nor death's terrors can pry a single child of God loose from the Father's everlasting love."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Romans 8 unites justification, sanctification, adoption, providence, and glorification into an unbreakable golden chain of assurance.",
      notes: {
        "1, 28, 38-39": "Assurance does not rest on fluctuating emotions, but on the finished work of Christ and the sovereign purpose of God."
      }
    },
    expositors: {
      overview: "Original literary synthesis: The chapter is symphony-like—moving from legal acquittal (v. 1) to pneumatic life (vv. 2–17) to cosmic hope (vv. 18–27) to soaring rhetorical triumph (vv. 31–39).",
      notes: {
        "31-39": "Five rapid courtroom questions dismantle every conceivable accusation against God's elect."
      }
    }
  },
  "1co:13": {
    jfb: {
      overview: "Positioned right between discussions of spiritual gifts (chs. 12 and 14), Paul demonstrates that love (agape) is the indispensable atmosphere of every true gift.",
      notes: {
        "4-7": "Notably, Paul describes love entirely with active verbs—not sentimental feelings, but concrete patience, kindness, and perseverance.",
        "13": "Faith and hope endure for this age and culminate in sight; love remains eternally unchanged."
      }
    },
    matthewHenry: {
      overview: "Eloquent tongues, brilliant knowledge, and grand sacrifices ring hollow without love. Here is a mirror to examine our daily temper toward family, church, and neighbor.",
      notes: {
        "4": "Love bears provocations patiently and stays active in kindness even toward the undeserving.",
        "13": "Faith takes hold of God, hope anticipates heaven, and love shines like the very life of God within us forever."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Agape love is volitional, sacrificial, truth-committed love—refusing envy, self-promotion, irritability, and resentment.",
      notes: {
        "4-8": "Replace the word 'charity/love' with Christ's name, and the passage becomes a portrait of the Savior; replace it with our own, and it calls us to repentance and growth."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Written as a prose-hymn at the rhetorical hub of 1 Corinthians, ch. 13 corrects Corinthian triumphalism by elevating self-giving love above flashy display.",
      notes: {
        "6-7": "Love never compromises truth to appear agreeable; it 'rejoices in the truth' while enduring hardship with steadfast hope."
      }
    }
  },
  "eph:2": {
    jfb: {
      overview: "Paul traces salvation's vast arc: spiritually dead ('in sins'), interrupted by God's mercy ('But God'), raised by grace through faith, and shaped as God's workmanship.",
      notes: {
        "4": "'But God' marks the decisive turning point of redemption—divine initiative rescuing helpless humanity.",
        "8-9": "Salvation is pure gift—excluding human boasting entirely.",
        "10": "'Workmanship' (poiema) evokes a master artisan's crafted poem or masterpiece."
      }
    },
    matthewHenry: {
      overview: "We contribute nothing to earn our salvation, yet saved people are recreated to walk gladly in good works. Grace humbles pride and awakens thankful obedience.",
      notes: {
        "8-10": "Good works are not the root of salvation, but its inevitable fruit—proof that God has genuinely recreated the heart."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Ephesians 2:1–10 defines both total inability ('dead') and sovereign regeneration ('quickened us together'), guarding sola gratia and sola fide.",
      notes: {
        "8-10": "Salvation is by grace alone, through faith alone, in Christ alone—yet never a faith that remains alone."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Strong temporal contrast drives vv. 1–10: 'once dead' (vv. 1–3) vs. 'now alive/seated' (vv. 4–7), crowned by a concise theological summary (vv. 8–10).",
      notes: {
        "10": "The word poiema balances forensic grace with artistic purpose—every believer is designed for meaningful service."
      }
    }
  },
  "php:4": {
    jfb: {
      overview: "Writing from Roman imprisonment, Paul shares the secret of radiant joy, unshakeable peace, disciplined thought life, and resilient contentment in Christ.",
      notes: {
        "6": "'Be careful' means 'be anxiously pulled apart.' Prayerful thanksgiving replaces worried rumination.",
        "7": "'Keep' (phrouresei) is a military term meaning 'stand garrison guard over' the heart and mind.",
        "13": "Contentment (v. 11) sets the context for v. 13: strength in Christ enables endurance in both abundance and scarcity."
      }
    },
    matthewHenry: {
      overview: "Prayer is the golden key that unlocks the storehouse of God's peace. Whatever weighs down the spirit, spread it before the Father with thanksgiving.",
      notes: {
        "6-7": "There is no better remedy for anxiety than thankful prayer—God's peace guards the soul far better than human logic can explain.",
        "13": "In our own strength we stumble over small burdens; through Christ strengthening us we endure whatever He assigns."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Philippians 4:6–8 offers a three-part biblical antidote to anxiety: right praying (vv. 6–7), right thinking (v. 8), and right living (v. 9).",
      notes: {
        "13": "Often misused for athletic victory, v. 13 actually proclaims sufficiency in Christ through suffering, hunger, and poverty."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Paul weaves Roman military and Stoic vocabulary ('garrison,' 'content/autarkes') into radically Christ-centered theology: true stability rests in union with Jesus, not detachment.",
      notes: {
        "4-9": "Joy, gentleness, prayer, and peace form a tight pastoral tapestry designed for a pressured church."
      }
    }
  },
  "heb:11": {
    jfb: {
      overview: "The famed 'Hall of Faith' opens by defining what faith accomplishes—giving concrete assurance to hoped-for promises and visible conviction of unseen realities.",
      notes: {
        "1": "'Substance' (hypostasis) conveys title-deed certainty; 'evidence' (elenchos) means persuasive proof.",
        "6": "True faith rests on two foundational convictions: God exists, and God generously rewards earnest seekers."
      }
    },
    matthewHenry: {
      overview: "Faith sees further than natural eyes can reach. It turns God's promises into present reality and steadies the believer's steps through uncharted paths.",
      notes: {
        "1": "Faith is the anchor that keeps the soul steady when visible circumstances seem wholly contrary to God's promise.",
        "6": "No religious ritual can substitute for heartfelt confidence in God's goodness and truth."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Biblical faith is never blind wishful thinking; it is grounded confidence in the unchanging character and sworn promises of God.",
      notes: {
        "1, 6": "Every exemplar listed in ch. 11 acted on God's revelation—genuine faith always produces obedient steps."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Using anaphora ('By faith... by faith...'), the preacher of Hebrews encourages wavering listeners to endure by lining up behind centuries of faithful witnesses.",
      notes: {
        "1-6": "Faith bridges present trial and promised consummation."
      }
    }
  },
  "jas:1": {
    jfb: {
      overview: "Practical and direct, James teaches how testing matures character, why wisdom must be asked in faith, and why hearing Scripture demands obedient doing.",
      notes: {
        "2": "'Count it all joy' calls for deliberate mental evaluation of trials—not enjoying pain, but valuing the endurance it produces.",
        "5": "God gives wisdom 'liberally' (simply, generously) and never scolds His children for asking too often."
      }
    },
    matthewHenry: {
      overview: "Faith grows strongest under weather. Rather than resenting trials, ask the generous Father for wisdom to learn every lesson He intends.",
      notes: {
        "5": "We need not hesitate to approach God; He delights to answer sincere prayers for guidance.",
        "22": "Listening without obeying deceives only ourselves—truth truly enters the heart when it governs our deeds."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: James insists that genuine faith proves itself visibly—in joy under trial, prayer for wisdom, controlled speech, and obedient action.",
      notes: {
        "2-5": "Trials are not accidents to escape hastily; they are divine workshops forging Christlike maturity."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Reflecting the style of Proverbs and the Sermon on the Mount, James ch. 1 acts as an overture introducing key motifs unpacked throughout the epistle.",
      notes: {
        "17-22": "The Father's unwavering goodness anchors our trust amid shifting trials."
      }
    }
  },
  "1jn:4": {
    jfb: {
      overview: "John crowns his meditation on assurance by rooting Christian ethics directly in God's own nature: 'God is love.'",
      notes: {
        "8": "'God is love' defines His essence—holy, self-giving, covenant love—not merely an occasional mood.",
        "18": "Maturing in assurance of God's love expels slavish dread of condemnation.",
        "19": "Human love is always derivative and responsive: God loved us first at the cross."
      }
    },
    matthewHenry: {
      overview: "The love of God in Christ is both the fountain of our comfort and the pattern for how we treat every person around us.",
      notes: {
        "18-19": "The more deeply we taste God's forgiving love, the more tormenting fear melts into confident childlike trust."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Genuine love for God and genuine love for fellow believers are inseparable; love is the unmistakable birthmark of regeneration.",
      notes: {
        "7-8, 19": "Notice the priority of grace: 'because he first loved us'—sovereign initiative awakens grateful devotion."
      }
    },
    expositors: {
      overview: "Original literary synthesis: John spirals around three interlocking themes—truth, love, and assurance—building to the pastoral climax in v. 19.",
      notes: {
        "7-19": "Love is defined historically by the sending of the Son (vv. 9–10), guarding against vague sentimentality."
      }
    }
  },
  "rev:21": {
    jfb: {
      overview: "The Bible closes where it began, yet infinitely higher: no curse, no tears, no death, and God dwelling face-to-face with His redeemed people forever.",
      notes: {
        "3": "The covenant promise echoed from Exodus through Ezekiel reaches eternal fulfillment: God Himself dwells with humanity.",
        "4": "'Wipe away' pictures a tender parent comforting a weeping child—every trace of sorrow erased permanently."
      }
    },
    matthewHenry: {
      overview: "Here is the final harbor for every weary pilgrim. All earthly tears are temporary, for the day approaches when Christ makes all things gloriously new.",
      notes: {
        "4-5": "Let this sure hope lift heavy hearts today: the former things of pain and mourning have an expiration date; joy with God has none."
      }
    },
    macarthur: {
      overview: "Original expository synthesis: Revelation 21 marks the consummation of redemptive history—not escape into disembodied clouds, but redeemed cosmos, resurrected life, and immediate communion with God.",
      notes: {
        "1-5": "Notice the contrast between the first creation marred by sin and the new creation permanently sealed in holiness."
      }
    },
    expositors: {
      overview: "Original literary synthesis: Forming a grand canonical inclusio with Genesis 1–2, Revelation 21–22 replaces darkness, exile, and death with unending light, intimacy, and renewal.",
      notes: {
        "5": "'Behold, I make all things new'—not merely discarding creation, but renewing and glorifying it forever."
      }
    }
  }
};
