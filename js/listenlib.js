// listenlib.js — «مكتبة الاستماع»: 25 مقطع صوت بشري (LibriVox, ملكية عامة) + نص كل قصة + سؤالين لكل مقطع،
// وقطعة طويلة (٤ دقايق) بسؤال تلخيص ومفردات مستخرجة منها.
// كل المقاطع من نفس المجموعة اللي اتأكد إنها بتشتغل من الصفحة الحية (archive.org, CORS مفتوح).
import { esc, toast, addToBank, speak } from './core.js';

const $ = (id) => document.getElementById(id);
const BASE = 'https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_';
const LSK = 'englishlab.listen.v1';

const LIB = [{"id": "f01", "en": "The Butcher And His Customers", "ar": "الجزار وزباينه", "secs": 87, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_01_aesop_64kb.mp3", "text": "Two Men were buying meat at a Butcher's stall in the market-place, and, while the Butcher's back was turned for a moment, one of them snatched up a joint and hastily thrust it under the other's cloak, where it could not be seen. When the Butcher turned round, he missed the meat at once, and charged them with having stolen it: but the one who had taken it said he hadn't got it, and the one who had got it said he hadn't taken it. The Butcher felt sure they were deceiving him, but he only said, \"You may cheat me with your lying, but you can't cheat the gods, and they won't let you off so lightly.\" Prevarication often amounts to perjury.", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "When the _____ turned round, he missed the meat at once, and charged them with having stolen it: but the one who had taken it said he hadn't got it, and the one who had got it said he hadn't taken it.", "o": ["moment", "Butcher", "scared", "market-place"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Two Men were buying meat at a Butcher's stall in the market-place, and, while the Butcher's back was turned for a moment, one of them snatched up a joint and hastily thrust it under the other's cloak, where it could not be seen.", "This was because he had no great opinion of the simple country deities, but thought that the thief would not pass undetected by the shrewder gods of the town.", "Once upon a time all the Rivers combined to protest against the action of the Sea in making their waters salt."], "a": 0}], "last": "The Butcher felt sure they were deceiving him, but he only said, \"You may cheat me with your lying, but you can't cheat the gods, and they won't let you off so "}, {"id": "f02", "en": "Hercules And Minerva", "ar": "هرقل ومينيرفا", "secs": 90, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_02_aesop_64kb.mp3", "text": "Hercules was once travelling along a narrow road when he saw lying on the ground in front of him what appeared to be an apple, and as he passed he stamped upon it with his heel. To his astonishment, instead of being crushed it doubled in size; and, on his attacking it again and smiting it with his club, it swelled up to an enormous size and blocked up the whole road. Upon this he dropped his club, and stood looking at it in amazement. Just then Minerva appeared, and said to him, \"Leave it alone, my friend; that which you see before you is the apple of discord: if you do not meddle with it, it remains small as it was at first, but if you resort to violence it swells into the thing you see.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "Upon this he dropped his club, and stood looking at it in _____.", "o": ["ground", "friend", "narrow", "amazement"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Disappointed at its barrenness he determined to cut it down, and went and fetched his axe for the purpose.", "Upon this he dropped his club, and stood looking at it in amazement.", "A certain man had two children, a boy and a girl: and the boy was as good-looking as the girl was plain."], "a": 1}], "last": "Just then Minerva appeared, and said to him, \"Leave it alone, my friend; that which you see before you is the apple of discord: if you do not meddle with it, it"}, {"id": "f03", "en": "The Fox Who Served A Lion", "ar": "التعلب اللي خدم أسد", "secs": 60, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_03_aesop_64kb.mp3", "text": "A Lion had a Fox to attend on him, and whenever they went hunting the Fox found the prey and the Lion fell upon it and killed it, and then they divided it between them in certain proportions. But the Lion always got a very large share, and the Fox a very small one, which didn't please the latter at all; so he determined to set up on his own account. He began by trying to steal a lamb from a flock of sheep: but the shepherd saw him and set his dogs on him. The hunter was now the hunted, and was very soon caught and despatched by the dogs. Better servitude with safety than freedom with danger.", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "He began by trying to steal a lamb from a flock of sheep: but the _____ saw him and set his dogs on him.", "o": ["hunted", "latter", "dainty", "shepherd"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["All men are more concerned to recover what they lose than to acquire what they lack.", "Delighted with his find he threw down his axe, saying, \"The old tree is worth keeping after all.\" Utility is most men's test of worth.", "But the Lion always got a very large share, and the Fox a very small one, which didn't please the latter at all; so he determined to set up on his own account."], "a": 2}], "last": "Better servitude with safety than freedom with danger."}, {"id": "f04", "en": "The Quack Doctor", "ar": "الطبيب النصّاب", "secs": 100, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_04_aesop_64kb.mp3", "text": "A certain man fell sick and took to his bed. He consulted a number of doctors from time to time, and they all, with one exception, told him that his life was in no immediate danger, but that his illness would probably last a considerable time. The one who took a different view of his case, who was also the last to be consulted, bade him prepare for the worst: \"You have not twenty-four hours to live,\" said he, \"and I fear I can do nothing.\" As it turned out, however, he was quite wrong; for at the end of a few days the sick man quitted his bed and took a walk abroad, looking, it is true, as pale as a ghost. In the course of his walk he met the Doctor who had prophesied his death. \"Dear me,\" said the latter, \"how do you do? You are fresh from the other world, no doubt. Pray, how are our departed friends getting on there?\" \"Most comfortably,\" replied the other, \"for they have drunk the water of oblivion, and have forgotten all the troubles of life. By the way, just before I left, the authorities were making arrangements to prosecute all the doctors, because they won't let sick men die in the course of nature, but use their arts to keep them alive. They were going to charge you along with the rest, till I assured them that you were no doctor, but a mere impostor.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "In the course of his walk he met the Doctor who had _____ his death.", "o": ["number", "two-edged", "prophesied", "illness"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A certain man fell sick and took to his bed.", "False faith may escape human punishment, but cannot escape the divine.", "A Bat, a Bramble, and a Seagull went into partnership and determined to go on a trading voyage together."], "a": 0}], "last": "They were going to charge you along with the rest, till I assured them that you were no doctor, but a mere impostor.\""}, {"id": "f05", "en": "The Lion, The Wolf, And The Fox", "ar": "الأسد والذيب والتعلب", "secs": 121, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_05_aesop_64kb.mp3", "text": "A Lion, infirm with age, lay sick in his den, and all the beasts of the forest came to inquire after his health with the exception of the Fox. The Wolf thought this was a good opportunity for paying off old scores against the Fox, so he called the attention of the Lion to his absence, and said, \"You see, sire, that we have all come to see how you are except the Fox, who hasn't come near you, and doesn't care whether you are well or ill.\" Just then the Fox came in and heard the last words of the Wolf. The Lion roared at him in deep displeasure, but he begged to be allowed to explain his absence, and said, \"Not one of them cares for you so much as I, sire, for all the time I have been going round to the doctors and trying to find a cure for your illness.\" \"And may I ask if you have found one?\" said the Lion. \"I have, sire,\" said the Fox, \"and it is this: you must flay a Wolf and wrap yourself in his skin while it is still warm.\" The Lion accordingly turned to the Wolf and struck him dead with one blow of his paw, in order to try the Fox's prescription; but the Fox laughed and said to himself, \"That's what comes of stirring up ill-will.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "A Lion, infirm with age, lay sick in his den, and all the beasts of the forest came to inquire after his health with the _____ of the Fox.", "o": ["attention", "invitation", "exception", "doctors"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Fox who had never seen a Lion one day met one, and was so terrified at the sight of him that he was ready to die with fear.", "A Lion, infirm with age, lay sick in his den, and all the beasts of the forest came to inquire after his health with the exception of the Fox.", "A Lion, enfeebled by age and no longer able to procure food for himself by force, determined to do so by cunning."], "a": 1}], "last": "\"I have, sire,\" said the Fox, \"and it is this: you must flay a Wolf and wrap yourself in his skin while it is still warm.\" The Lion accordingly turned to the Wo"}, {"id": "f06", "en": "Hercules And Plutus", "ar": "هرقل وبلوتوس", "secs": 80, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_06_aesop_64kb.mp3", "text": "When Hercules was received among the gods and was entertained at a banquet by Jupiter, he responded courteously to the greetings of all with the exception of Plutus, the god of wealth. When Plutus approached him, he cast his eyes upon the ground, and turned away and pretended not to see him. Jupiter was surprised at this conduct on his part, and asked why, after having been so cordial with all the other gods, he had behaved like that to Plutus. \"Sire,\" said Hercules, \"I do not like Plutus, and I will tell you why. When we were on earth together I always noticed that he was to be found in the company of scoundrels.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "Jupiter was _____ at this conduct on his part, and asked why, after having been so cordial with all the other gods, he had behaved like that to Plutus.", "o": ["greetings", "wretched", "surprised", "banquet"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Blacksmith had a little Dog, which used to sleep when his master was at work, but was very wide awake indeed when it was time for meals.", "\"Sire,\" said Hercules, \"I do not like Plutus, and I will tell you why.", "One fine day in winter some Ants were busy drying their store of corn, which had got rather damp during a long spell of rain."], "a": 1}], "last": "When we were on earth together I always noticed that he was to be found in the company of scoundrels.\""}, {"id": "f07", "en": "The Fox And The Leopard", "ar": "التعلب والفهد", "secs": 53, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_07_aesop_64kb.mp3", "text": "A Fox and a Leopard were disputing about their looks, and each claimed to be the more handsome of the two. The Leopard said, \"Look at my smart coat; you have nothing to match that.\" But the Fox replied, \"Your coat may be smart, but my wits are smarter still.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "The _____ said, \"Look at my smart coat; you have nothing to match that.\" But the Fox replied, \"Your coat may be smart, but my wits are smarter still.\"", "o": ["looks", "Leopard", "instant", "force"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["But if we kill them, others, who have no experience, will be set to slaughter us, and will by their bungling inflict great sufferings upon us.", "A Fox and a Leopard were disputing about their looks, and each claimed to be the more handsome of the two.", "A Wolf hung about near a flock of sheep for a long time, but made no attempt to molest them."], "a": 1}], "last": "The Leopard said, \"Look at my smart coat; you have nothing to match that.\" But the Fox replied, \"Your coat may be smart, but my wits are smarter still.\""}, {"id": "f08", "en": "The Fox And The Hedgehog", "ar": "التعلب والقنفذ", "secs": 94, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_08_aesop_64kb.mp3", "text": "A Fox, in swimming across a rapid river, was swept away by the current and carried a long way downstream in spite of his struggles, until at last, bruised and exhausted, he managed to scramble on to dry ground from a backwater. As he lay there unable to move, a swarm of horseflies settled on him and sucked his blood undisturbed, for he was too weak even to shake them off. A Hedgehog saw him, and asked if he should brush away the flies that were tormenting him; but the Fox replied, \"Oh, please, no, not on any account, for these flies have sucked their fill and are taking very little from me now; but, if you drive them off, another swarm of hungry ones will come and suck all the blood I have left, and leave me without a drop in my veins.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "As he lay there unable to move, a swarm of horseflies settled on him and sucked his blood _____, for he was too weak even to shake them off.", "o": ["rapid", "current", "undisturbed", "market-place"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A certain man made a wooden Image of Mercury, and exposed it for sale in the market.", "But the poor half-starved beast sank down under his weight, and said to his rider, \"You will have to go into battle on foot this time.", "As he lay there unable to move, a swarm of horseflies settled on him and sucked his blood undisturbed, for he was too weak even to shake them off."], "a": 2}], "last": "A Hedgehog saw him, and asked if he should brush away the flies that were tormenting him; but the Fox replied, \"Oh, please, no, not on any account, for these fl"}, {"id": "f09", "en": "The Crow And The Raven", "ar": "الغُراب والغُراب الأسود", "secs": 94, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_09_aesop_64kb.mp3", "text": "A Crow became very jealous of a Raven, because the latter was regarded by men as a bird of omen which foretold the future, and was accordingly held in great respect by them. She was very anxious to get the same sort of reputation herself; and, one day, seeing some travellers approaching, she flew on to a branch of a tree at the roadside and cawed as loud as she could. The travellers were in some dismay at the sound, for they feared it might be a bad omen; till one of them, spying the Crow, said to his companions, \"It's all right, my friends, we can go on without fear, for it's only a crow and that means nothing.\" Those who pretend to be something they are not only make themselves ridiculous.", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "till one of them, spying the Crow, said to his _____, \"It's all right, my friends, we can go on without fear, for it's only a crow and that means nothing.\" Those who pretend to be something they are not only make themselves ridiculous.", "o": ["latter", "future", "astonishment", "companions"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Dog was crossing a plank bridge over a stream with a piece of meat in his mouth, when he happened to see his own reflection in the water.", "A Crow became very jealous of a Raven, because the latter was regarded by men as a bird of omen which foretold the future, and was accordingly held in great respect by them.", "A Rose and an Amaranth blossomed side by side in a garden, and the Amaranth said to her neighbour, \"How I envy you your beauty and your sweet scent!"], "a": 1}], "last": "The travellers were in some dismay at the sound, for they feared it might be a bad omen; till one of them, spying the Crow, said to his companions, \"It's all ri"}, {"id": "f10", "en": "The Witch", "ar": "الساحرة", "secs": 79, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_10_aesop_64kb.mp3", "text": "A Witch professed to be able to avert the anger of the gods by means of charms, of which she alone possessed the secret; and she drove a brisk trade, and made a fat livelihood out of it. But certain persons accused her of black magic and carried her before the judges, and demanded that she should be put to death for dealings with the Devil. She was found guilty and condemned to death: and one of the judges said to her as she was leaving the dock, \"You say you can avert the anger of the gods. How comes it, then, that you have failed to disarm the enmity of men?\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "She was found guilty and _____ to death: and one of the judges said to her as she was leaving the dock, \"You say you can avert the anger of the gods.", "o": ["attempt", "condemned", "secret", "brisk"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["But certain persons accused her of black magic and carried her before the judges, and demanded that she should be put to death for dealings with the Devil.", "When Plutus approached him, he cast his eyes upon the ground, and turned away and pretended not to see him.", "Now, if there is one thing that frightens a Lion, it is the crowing of a Cock: and this one had no sooner heard the noise than he fled."], "a": 0}], "last": "How comes it, then, that you have failed to disarm the enmity of men?\""}, {"id": "f11", "en": "The Old Man And Death", "ar": "العجوز والموت", "secs": 79, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_11_aesop_64kb.mp3", "text": "An Old Man cut himself a bundle of faggots in a wood and started to carry them home. He had a long way to go, and was tired out before he had got much more than half-way. Casting his burden on the ground, he called upon Death to come and release him from his life of toil. The words were scarcely out of his mouth when, much to his dismay, Death stood before him and professed his readiness to serve him. He was almost frightened out of his wits, but he had enough presence of mind to stammer out, \"Good sir, if you'd be so kind, pray help me up with my burden again.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "He had a long way to go, and was tired out before he had got much more than _____.", "o": ["deputation", "half-way", "ground", "bundle"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A few strokes showed that it was hollow inside and contained a swarm of bees and a large store of honey.", "Prometheus did as he was bidden, and this is the reason why some people have the forms of men but the souls of beasts.", "An Old Man cut himself a bundle of faggots in a wood and started to carry them home."], "a": 2}], "last": "He was almost frightened out of his wits, but he had enough presence of mind to stammer out, \"Good sir, if you'd be so kind, pray help me up with my burden agai"}, {"id": "f12", "en": "The Miser", "ar": "البخيل", "secs": 101, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_12_aesop_64kb.mp3", "text": "A Miser sold everything he had, and melted down his hoard of gold into a single lump, which he buried secretly in a field. Every day he went to look at it, and would sometimes spend long hours gloating over his treasure. One of his men noticed his frequent visits to the spot, and one day watched him and discovered his secret. Waiting his opportunity, he went one night and dug up the gold and stole it. Next day the Miser visited the place as usual, and, finding his treasure gone, fell to tearing his hair and groaning over his loss. In this condition he was seen by one of his neighbours, who asked him what his trouble was. The Miser told him of his misfortune; but the other replied, \"Don't take it so much to heart, my friend; put a brick into the hole, and take a look at it every day: you won't be any worse off than before, for even when you had your gold it was of no earthly use to you.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "Next day the Miser visited the place as usual, and, finding his _____ gone, fell to tearing his hair and groaning over his loss.", "o": ["treasure", "hoard", "applause", "single"], "a": 0}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Among the crowd was a Fox, who called out, \"You a doctor!", "Forthwith the other Cock came out of his corner and ruled the roost without a rival.", "A Miser sold everything he had, and melted down his hoard of gold into a single lump, which he buried secretly in a field."], "a": 2}], "last": "The Miser told him of his misfortune; but the other replied, \"Don't take it so much to heart, my friend; put a brick into the hole, and take a look at it every "}, {"id": "f13", "en": "The Foxes And The River", "ar": "التعالب والنهر", "secs": 99, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_13_aesop_64kb.mp3", "text": "A number of Foxes assembled on the bank of a river and wanted to drink; but the current was so strong and the water looked so deep and dangerous that they didn't dare to do so, but stood near the edge encouraging one another not to be afraid. At last one of them, to shame the rest, and show how brave he was, said, \"I am not a bit frightened! See, I'll step right into the water!\" He had no sooner done so than the current swept him off his feet. When the others saw him being carried down-stream they cried, \"Don't go and leave us! Come back and show us where we too can drink with safety.\" But he replied, \"I'm afraid I can't yet: I want to go to the seaside, and this current will take me there nicely. When I come back I'll show you with pleasure.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "See, I'll step right into the water!\" He had no sooner done so than the _____ swept him off his feet.", "o": ["seaside", "others", "plough", "current"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["At last one of them, to shame the rest, and show how brave he was, said, \"I am not a bit frightened!", "Oh, I took a lesson from the Ass.\" Happy is he who learns from the misfortunes of others.", "A few days later he had some friends to dinner, and produced the Swan, and bade it sing for their entertainment: but the Swan remained silent."], "a": 0}], "last": "When I come back I'll show you with pleasure.\""}, {"id": "f14", "en": "The Horse And The Stag", "ar": "الحصان والأيّل", "secs": 95, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_14_aesop_64kb.mp3", "text": "There was once a Horse who used to graze in a meadow which he had all to himself. But one day a Stag came into the meadow, and said he had as good a right to feed there as the Horse, and moreover chose all the best places for himself. The Horse, wishing to be revenged upon his unwelcome visitor, went to a man and asked if he would help him to turn out the Stag. \"Yes,\" said the man, \"I will by all means; but I can only do so if you let me put a bridle in your mouth and mount on your back.\" The Horse agreed to this, and the two together very soon turned the Stag out of the pasture: but when that was done, the Horse found to his dismay that in the man he had got a master for good.", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "But one day a Stag came into the _____, and said he had as good a right to feed there as the Horse, and moreover chose all the best places for himself.", "o": ["borrowed", "meadow", "bridle", "unwelcome"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Labourer's little son was bitten by a Snake and died of the wound.", "There was once a Horse who used to graze in a meadow which he had all to himself.", "\"I was once a princess,\" said she, \"the daughter of a King of Athens, but my husband used me cruelly, and cut out my tongue for a slight fault."], "a": 1}], "last": "\"Yes,\" said the man, \"I will by all means; but I can only do so if you let me put a bridle in your mouth and mount on your back.\" The Horse agreed to this, and "}, {"id": "f15", "en": "The Fox And The Bramble", "ar": "التعلب والشوك", "secs": 62, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_15_aesop_64kb.mp3", "text": "In making his way through a hedge a Fox missed his footing and caught at a Bramble to save himself from falling. Naturally, he got badly scratched, and in disgust he cried to the Bramble, \"It was your help I wanted, and see how you have treated me! I'd sooner have fallen outright.\" The Bramble, interrupting him, replied, \"You must have lost your wits, my friend, to catch at me, who am myself always catching at others.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "_____, he got badly scratched, and in disgust he cried to the Bramble, \"It was your help I wanted, and see how you have treated me!", "o": ["hedge", "mirror", "Naturally", "footing"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["The Hunter readily agreed; but the Horseman had no sooner got the hare in his hands than he set spurs to his horse and went off at full gallop.", "In making his way through a hedge a Fox missed his footing and caught at a Bramble to save himself from falling.", "He presently came up with him, and the Slave, in the hope of avoiding capture, slipped into a treadmill and hid himself there."], "a": 1}], "last": "I'd sooner have fallen outright.\" The Bramble, interrupting him, replied, \"You must have lost your wits, my friend, to catch at me, who am myself always catchin"}, {"id": "f16", "en": "The Fox And The Snake", "ar": "التعلب والحيّة", "secs": 50, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_16_aesop_64kb.mp3", "text": "A Snake, in crossing a river, was carried away by the current, but managed to wriggle on to a bundle of thorns which was floating by, and was thus carried at a great rate down-stream. A Fox caught sight of it from the bank as it went whirling along, and called out, \"Gad! the passenger fits the ship!\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "A Fox caught sight of it from the bank as it went _____ along, and called out, \"Gad!", "o": ["whirling", "current", "amount", "bundle"], "a": 0}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Dolphin saw him, and, supposing him to be a man, took him on his back and began swimming towards the shore.", "A Fox caught sight of it from the bank as it went whirling along, and called out, \"Gad!", "When the fight was over, the beaten one went and hid himself in a dark corner; while the victor flew up on to the roof of the stables and crowed lustily."], "a": 1}], "last": "the passenger fits the ship!\""}, {"id": "f17", "en": "The Lion, The Fox, And The Stag", "ar": "الأسد والتعلب والأيّل", "secs": 238, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_17_aesop_64kb.mp3", "text": "A Lion lay sick in his den, unable to provide himself with food. So he said to his friend the Fox, who came to ask how he did, \"My good friend, I wish you would go to yonder wood and beguile the big Stag, who lives there, to come to my den: I have a fancy to make my dinner off a stag's heart and brains.\" The Fox went to the wood and found the Stag and said to him, \"My dear sir, you're in luck. You know the Lion, our King: well, he's at the point of death, and has appointed you his successor to rule over the beasts. I hope you won't forget that I was the first to bring you the good news. And now I must be going back to him; and, if you take my advice, you'll come too and be with him at the last.\" The Stag was highly flattered, and followed the Fox to the Lion's den, suspecting nothing. No sooner had he got inside than the Lion sprang upon him, but he misjudged his spring, and the Stag got away with only his ears torn, and returned as fast as he could to the shelter of the wood. The Fox was much mortified, and the Lion, too, was dreadfully disappointed, for he was getting very hungry in spite of his illness. So he begged the Fox to have another try at coaxing the Stag to his den. \"It'll be almost impossible this time,\" said the Fox, \"but I'll try\"; and off he went to the wood a second time, and found the Stag resting and trying to recover from his fright. As soon as he saw the Fox he cried, \"You scoundrel, what do you mean by trying to lure me to my death like that? Take yourself off, or I'll do you to death with my horns.\" But the Fox was entirely shameless. \"What a coward you were,\" said he; \"surely you didn't think the Lion meant any harm? Why, he was only going to whisper some royal secrets into your ear when you went off like a scared rabbit. You have rather disgusted him, and I'm not sure he won't make the wolf King instead, unless you come back at once and show you've got some spirit. I promise you he won't hurt you, and I will be your faithful servant.\" The Stag was foolish enough to be persuaded to return, and this time the Lion made no mistake, but overpowered him, and feasted right royally upon his carcase. The Fox, meanwhile, watched his chance and, when the Lion wasn't looking, filched away the brains to reward him for his trouble. Presently the Lion began searching for them, of course without success: and the Fox, who was watching him, said, \"I don't think it's much use your looking for the brains: a creature who twice walked into a Lion's den can't have got any.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "You know the Lion, our King: well, he's at the point of death, and has appointed you his _____ to rule over the beasts.", "o": ["entirely", "dinner", "successor", "fancy"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Between them, they left not a hair in his head, and he became perfectly bald.", "He noticed that the great beast cocked up his ears all the time, as if he were listening for something, and he asked him why he did so.", "A Lion lay sick in his den, unable to provide himself with food."], "a": 2}], "last": "Presently the Lion began searching for them, of course without success: and the Fox, who was watching him, said, \"I don't think it's much use your looking for t"}, {"id": "f18", "en": "The Man Who Lost His Spade", "ar": "الراجل اللي ضيّع مجرفته", "secs": 88, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_18_aesop_64kb.mp3", "text": "A Man was engaged in digging over his vineyard, and one day on coming to work he missed his Spade. Thinking it may have been stolen by one of his labourers, he questioned them closely, but they one and all denied any knowledge of it. He was not convinced by their denials, and insisted that they should all go to the town and take oath in a temple that they were not guilty of the theft. This was because he had no great opinion of the simple country deities, but thought that the thief would not pass undetected by the shrewder gods of the town. When they got inside the gates the first thing they heard was the town crier proclaiming a reward for information about a thief who had stolen something from the city temple. \"Well,\" said the Man to himself, \"it strikes me I had better go back home again. If these town gods can't detect the thieves who steal from their own temples, it's scarcely likely they can tell me who stole my Spade.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "Thinking it may have been stolen by one of his labourers, he _____ them closely, but they one and all denied any knowledge of it.", "o": ["princess", "questioned", "denials", "vineyard"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Turning in a temper to the ant-heap he stamped upon it and crushed hundreds of unoffending ants.", "So they sent a deputation to him to protest against his action.", "A Man was engaged in digging over his vineyard, and one day on coming to work he missed his Spade."], "a": 2}], "last": "If these town gods can't detect the thieves who steal from their own temples, it's scarcely likely they can tell me who stole my Spade.\""}, {"id": "f19", "en": "The Partridge And The Fowler", "ar": "الحجلة وصيّاد الطيور", "secs": 67, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_19_aesop_64kb.mp3", "text": "A Fowler caught a Partridge in his nets, and was just about to wring its neck when it made a piteous appeal to him to spare its life and said, \"Do not kill me, but let me live and I will repay you for your kindness by decoying other partridges into your nets.\" \"No,\" said the Fowler, \"I will not spare you. I was going to kill you anyhow, and after that treacherous speech you thoroughly deserve your fate.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "I was going to kill you anyhow, and after that _____ speech you thoroughly deserve your fate.\"", "o": ["cow-house", "ravening", "piteous", "treacherous"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["But the Eagle never noticed the Beetle because it was so small, seized the hare and ate her up.", "I was going to kill you anyhow, and after that treacherous speech you thoroughly deserve your fate.\"", "Why, how can you set up to heal others when you cannot even cure your own lame legs and blotched and wrinkled skin?\" Physician, heal thyself."], "a": 1}], "last": "I was going to kill you anyhow, and after that treacherous speech you thoroughly deserve your fate.\""}, {"id": "f20", "en": "The Runaway Slave", "ar": "العبد الهارب", "secs": 57, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_20_aesop_64kb.mp3", "text": "A Slave, being discontented with his lot, ran away from his master. He was soon missed by the latter, who lost no time in mounting his horse and setting out in pursuit of the fugitive. He presently came up with him, and the Slave, in the hope of avoiding capture, slipped into a treadmill and hid himself there. \"Aha,\" said his master, \"that's the very place for you, my man!\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "He was soon missed by the latter, who lost no time in _____ his horse and setting out in pursuit of the fugitive.", "o": ["mounting", "children", "treadmill", "luxuries"], "a": 0}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Dog was chasing a Wolf, and as he ran he thought what a fine fellow he was, and what strong legs he had, and how quickly they covered the ground.", "A Slave, being discontented with his lot, ran away from his master.", "A Stag fell sick and lay in a clearing in the forest, too weak to move from the spot."], "a": 1}], "last": "\"Aha,\" said his master, \"that's the very place for you, my man!\""}, {"id": "f21", "en": "The Hunter And The Woodman", "ar": "الصيّاد والحطّاب", "secs": 58, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_21_aesop_64kb.mp3", "text": "A Hunter was searching in the forest for the tracks of a lion, and, catching sight presently of a Woodman engaged in felling a tree, he went up to him and asked him if he had noticed a lion's footprints anywhere about, or if he knew where his den was. The Woodman answered, \"If you will come with me, I will show you the lion himself.\" The Hunter turned pale with fear, and his teeth chattered as he replied, \"Oh, I'm not looking for the lion, thanks, but only for his tracks.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "The Woodman answered, \"If you will come with me, I will show you the lion himself.\" The Hunter turned pale with fear, and his teeth chattered as he replied, \"Oh, I'm not looking for the lion, thanks, but only for his _____.\"", "o": ["heads", "forest", "tracks", "bosom"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["So they put their heads together, and decided to drink away at the river till it was shallow enough for them to reach the Hides.", "A Hunter was searching in the forest for the tracks of a lion, and, catching sight presently of a Woodman engaged in felling a tree, he went up to him and asked him if he had noticed a lion's footprints anywhere about, or if he knew where his den was.", "So when he next saw the Tortoise he asked him why he had not been at the banquet."], "a": 1}], "last": "The Woodman answered, \"If you will come with me, I will show you the lion himself.\" The Hunter turned pale with fear, and his teeth chattered as he replied, \"Oh"}, {"id": "f22", "en": "The Serpent And The Eagle", "ar": "الحية والنسر", "secs": 83, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_22_aesop_64kb.mp3", "text": "An Eagle swooped down upon a Serpent and seized it in his talons with the intention of carrying it off and devouring it. But the Serpent was too quick for him and had its coils round him in a moment; and then there ensued a life-and-death struggle between the two. A countryman, who was a witness of the encounter, came to the assistance of the Eagle, and succeeded in freeing him from the Serpent and enabling him to escape. In revenge the Serpent spat some of his poison into the man's drinking-horn. Heated with his exertions, the man was about to slake his thirst with a draught from the horn, when the Eagle knocked it out of his hand, and spilled its contents upon the ground. One good turn deserves another.", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "But the Serpent was too quick for him and had its coils round him in a moment; and then there ensued a _____ struggle between the two.", "o": ["talons", "acquaintance", "life-and-death", "intention"], "a": 2}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["Some Dogs once found a lion's skin, and were worrying it with their teeth.", "An Eagle swooped down upon a Serpent and seized it in his talons with the intention of carrying it off and devouring it.", "See, I'll step right into the water!\" He had no sooner done so than the current swept him off his feet."], "a": 1}], "last": "One good turn deserves another."}, {"id": "f23", "en": "The Rogue And The Oracle", "ar": "المحتال والوحي", "secs": 80, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_23_aesop_64kb.mp3", "text": "A Rogue laid a wager that he would prove the Oracle at Delphi to be untrustworthy by procuring from it a false reply to an inquiry by himself. So he went to the temple on the appointed day with a small bird in his hand, which he concealed under the folds of his cloak, and asked whether what he held in his hand were alive or dead. If the Oracle said \"dead,\" he meant to produce the bird alive: if the reply was \"alive,\" he intended to wring its neck and show it to be dead. But the Oracle was one too many for him, for the answer he got was this: \"Stranger, whether the thing that you hold in your hand be alive or dead is a matter that depends entirely on your own will.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "If the Oracle said \"dead,\" he meant to produce the bird alive: if the reply was \"alive,\" he _____ to wring its neck and show it to be dead.", "o": ["false", "intended", "stall", "wager"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["The more devoutly men render to him his due, the more lavish is he of that which he has to bestow.", "A Rogue laid a wager that he would prove the Oracle at Delphi to be untrustworthy by procuring from it a false reply to an inquiry by himself.", "When he reached home, he put him into his stable along with the other asses."], "a": 1}], "last": "But the Oracle was one too many for him, for the answer he got was this: \"Stranger, whether the thing that you hold in your hand be alive or dead is a matter th"}, {"id": "f24", "en": "The Horse And The Ass", "ar": "الحصان والحمار", "secs": 78, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_24_aesop_64kb.mp3", "text": "A Horse, proud of his fine harness, met an Ass on the high-road. As the Ass with his heavy burden moved slowly out of the way to let him pass, the Horse cried out impatiently that he could hardly resist kicking him to make him move faster. The Ass held his peace, but did not forget the other's insolence. Not long afterwards the Horse became broken-winded, and was sold by his owner to a farmer. One day, as he was drawing a dung-cart, he met the Ass again, who in turn derided him and said, \"Aha! you never thought to come to this, did you, you who were so proud! Where are all your gay trappings now?\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "The Ass held his _____, but did not forget the other's insolence.", "o": ["high-road", "peace", "event", "heavy"], "a": 1}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["As no one offered to buy it, however, he thought he would try to attract a purchaser by proclaiming the virtues of the Image.", "When the Woman heard his cries, she came and said, \"Why, are you weeping still?\" To which he replied, \"Yes, and I mean it this time.\"", "A Horse, proud of his fine harness, met an Ass on the high-road."], "a": 2}], "last": "Where are all your gay trappings now?\""}, {"id": "f25", "en": "The Dog Chasing A Wolf", "ar": "الكلب اللي بيجري ورا الذيب", "secs": 65, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_25_aesop_64kb.mp3", "text": "A Dog was chasing a Wolf, and as he ran he thought what a fine fellow he was, and what strong legs he had, and how quickly they covered the ground. \"Now, there's this Wolf,\" he said to himself, \"what a poor creature he is: he's no match for me, and he knows it and so he runs away.\" But the Wolf looked round just then and said, \"Don't you imagine I'm running away from you, my friend: it's your master I'm afraid of.\"", "q": [{"q": "كمّل الجملة زي ما سمعتها:", "s": "A Dog was chasing a Wolf, and as he ran he thought what a fine fellow he was, and what strong legs he had, and how quickly they covered the _____.", "o": ["harness", "friend", "hills", "ground"], "a": 3}, {"q": "أنهي جملة اتقالت فعلًا في القصة؟", "o": ["A Dog was chasing a Wolf, and as he ran he thought what a fine fellow he was, and what strong legs he had, and how quickly they covered the ground.", "A Fox who had never seen a Lion one day met one, and was so terrified at the sight of him that he was ready to die with fear.", "But they soon repented of their folly: for the Hawk killed more of them in a day than the Kite had done in a year."], "a": 0}], "last": "\"Now, there's this Wolf,\" he said to himself, \"what a poor creature he is: he's no match for me, and he knows it and so he runs away.\" But the Wolf looked round"}]

const LONG = {"id": "f17", "en": "The Lion, the Fox, and the Stag", "ar": "الأسد والتعلب والأيّل", "secs": 238, "url": "https://archive.org/download/aesop_fables_volume_eleven_librivox/fables_11_17_aesop_64kb.mp3", "text": "A Lion lay sick in his den, unable to provide himself with food. So he said to his friend the Fox, who came to ask how he did, \"My good friend, I wish you would go to yonder wood and beguile the big Stag, who lives there, to come to my den: I have a fancy to make my dinner off a stag's heart and brains.\" The Fox went to the wood and found the Stag and said to him, \"My dear sir, you're in luck. You know the Lion, our King: well, he's at the point of death, and has appointed you his successor to rule over the beasts. I hope you won't forget that I was the first to bring you the good news. And now I must be going back to him; and, if you take my advice, you'll come too and be with him at the last.\" The Stag was highly flattered, and followed the Fox to the Lion's den, suspecting nothing. No sooner had he got inside than the Lion sprang upon him, but he misjudged his spring, and the Stag got away with only his ears torn, and returned as fast as he could to the shelter of the wood. The Fox was much mortified, and the Lion, too, was dreadfully disappointed, for he was getting very hungry in spite of his illness. So he begged the Fox to have another try at coaxing the Stag to his den. \"It'll be almost impossible this time,\" said the Fox, \"but I'll try\"; and off he went to the wood a second time, and found the Stag resting and trying to recover from his fright. As soon as he saw the Fox he cried, \"You scoundrel, what do you mean by trying to lure me to my death like that? Take yourself off, or I'll do you to death with my horns.\" But the Fox was entirely shameless. \"What a coward you were,\" said he; \"surely you didn't think the Lion meant any harm? Why, he was only going to whisper some royal secrets into your ear when you went off like a scared rabbit. You have rather disgusted him, and I'm not sure he won't make the wolf King instead, unless you come back at once and show you've got some spirit. I promise you he won't hurt you, and I will be your faithful servant.\" The Stag was foolish enough to be persuaded to return, and this time the Lion made no mistake, but overpowered him, and feasted right royally upon his carcase. The Fox, meanwhile, watched his chance and, when the Lion wasn't looking, filched away the brains to reward him for his trouble. Presently the Lion began searching for them, of course without success: and the Fox, who was watching him, said, \"I don't think it's much use your looking for the brains: a creature who twice walked into a Lion's den can't have got any.\"", "summary": "احكي القصة في ٣–٤ جمل: إيه اللي حصل للأيّل، مين اللي استدرجه، وإيه اللي التعلب عمله في الآخر؟", "keys": [["stag", "الأيّل"], ["fox", "التعلب"], ["lion", "الأسد"], ["den", "العرين"], ["brain", "المخ/المخاخ"], ["persuad", "اقتنع/اتقنع"], ["coax", "اتقنع بالرقة"], ["killed", "اتقتل"], ["died", "مات"], ["feast", "اتاكل"], ["trick", "اتخدع"], ["trust", "وثق"]], "vocab": [["den", "عرين / وكر", "A Lion lay sick in his den."], ["beguile", "يستدرج بالكلام الحلو", "beg the big Stag to come to my den"], ["stag", "الأيّل (الغزال الكبير بقرون)", "the big Stag, who lives there"], ["successor", "اللي يخلفه في المنصب", "has appointed you his successor"], ["flattered", "اتنفخ من المدح", "The Stag was highly flattered"], ["mortified", "اتكسف واتضايق بشدة", "The Fox was much mortified"], ["coax", "يقنع بالرقة والإلحاح", "begged the Fox to coax the Stag"], ["lure", "يستدرج لفخ", "trying to lure me to my death"], ["shameless", "وقح ما عندوش حياء", "the Fox was entirely shameless"], ["filch", "ينشل / ياخد بخفة", "filched away the brains"]]};

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function marks() { try { return JSON.parse(localStorage.getItem(LSK) || '{}'); } catch (e) { return {}; } }
function saveMarks(m) { try { localStorage.setItem(LSK, JSON.stringify(m)); } catch (e) {} }

let cur = null;
let filter = 'all';
let llAudio = null;
let done = marks();

function rows() {
  if (filter === 'short') return LIB.filter((x) => x.secs < 90);
  if (filter === 'long') return LIB.filter((x) => x.secs >= 90);
  if (filter === 'new') return LIB.filter((x) => !done[x.id]);
  return LIB;
}

/* ---------------- offline: the tales on this device ---------------- */
const TALE_CACHE = 'el-tales-v1';

async function cacheInfo() {
  try {
    if (!('caches' in window)) return { count: 0, bytes: 0 };
    const c = await caches.open(TALE_CACHE);
    const keys = await c.keys();
    let bytes = 0;
    for (const k of keys) {
      const r = await c.match(k);
      if (!r) continue;
      const b = await r.clone().blob();
      bytes += b.size;
    }
    return { count: keys.length, bytes };
  } catch (e) { return { count: 0, bytes: 0 }; }
}

const fmtBytes = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' ميجا' : Math.max(1, Math.round(n / 1024)) + ' كيلو');

async function downloadTales(onStep) {
  if (!('caches' in window)) { toast('المتصفح ده مش بيدعم التخزين أوفلاين', 'bad'); return { count: 0, bytes: 0 }; }
  const c = await caches.open(TALE_CACHE);
  let done = 0;
  for (const item of LIB) {
    try {
      if (!(await c.match(item.url))) {
        const res = await fetch(item.url, { mode: 'cors' });
        if (res.ok) await c.put(item.url, res.clone());
      }
    } catch (e) { /* one bad file must not stop the rest */ }
    done += 1;
    if (onStep) onStep(done, LIB.length);
  }
  return cacheInfo();
}

async function srcFor(url) {
  try {
    if (!('caches' in window)) return url;
    const c = await caches.open(TALE_CACHE);
    const hit = await c.match(url);
    if (!hit) return url;
    const blob = await hit.blob();
    return URL.createObjectURL(blob);
  } catch (e) { return url; }
}

export function renderListenLib() {
  const host = $('llibCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">مكتبة الاستماع <em>Listening library</em></span>
      <span class="pill">${LIB.length} مقطع · صوت بشري حقيقي</span>
    </div>
    <p class="muted">قصص قصيرة (٥٠ ثانية – ٤ دقايق) بصوت بشري من LibriVox (ملكية عامة). كل مقطع معاه نص القصة وسؤالين: واحد تكمّل فيه جملة سمعتها، وواحد تختار الجملة اللي اتقالت فعلًا. اسمع الأول من غير النص، وبعدها افتح النص لو احتجت.</p>
    <div class="row gap wrap mt" id="llFilters">
      <button class="btn sm primary" data-f="all">كلها (${LIB.length})</button>
      <button class="btn sm" data-f="short">قصيرة (أقل من ١:٣٠)</button>
      <button class="btn sm" data-f="long">أطول (١:٣٠+)</button>
      <button class="btn sm" data-f="new">لسه ما سمعتهاش</button>
      <span class="pill" id="llProg"></span>
    </div>
    <div class="ll-offline mt">
      <button class="btn sm" id="llDl">نزّل الحكايات للاستماع أوفلاين</button>
      <span class="pill" id="llCacheInfo">بحسب…</span>
      <span class="muted">الملفات تتخزن على الجهاز وتفضل بعد ما تقفل الصفحة.</span>
    </div>
    <div class="ll-player mt">
      <audio id="llAudio" controls preload="metadata" style="width:100%"></audio>
      <div class="row gap wrap mt">
        <span class="pill" id="llNow">اختار مقطع من اللستة</span>
        <button class="btn sm" data-lrate="0.8">0.8×</button>
        <button class="btn sm" data-lrate="0.9">0.9×</button>
        <button class="btn sm" data-lrate="1">1×</button>
      </div>
    </div>
    <div id="llList" class="mt"></div>
    <div id="llPanel" class="mt"></div>`;

  llAudio = $('llAudio');
  host.querySelectorAll('[data-f]').forEach((b) => {
    b.onclick = () => {
      filter = b.dataset.f;
      host.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('primary', x === b));
      paintList();
    };
  });

  const dl = $('llDl');
  const info = $('llCacheInfo');
  const paintCache = async () => {
    const c = await cacheInfo();
    if (info) info.textContent = c.count ? `${c.count} من ${LIB.length} متخزنة · ${fmtBytes(c.bytes)}` : 'مفيش حكايات متخزنة';
  };
  if (dl) {
    dl.onclick = async () => {
      dl.disabled = true;
      dl.textContent = 'بنزّل…';
      const c = await downloadTales((n, total) => { dl.textContent = `بنزّل ${n} من ${total}`; });
      dl.disabled = false;
      dl.textContent = 'نزّل الحكايات للاستماع أوفلاين';
      if (info) info.textContent = `${c.count} من ${LIB.length} متخزنة · ${fmtBytes(c.bytes)}`;
      toast(c.count ? `اتخزن ${c.count} حكاية · ${fmtBytes(c.bytes)}` : 'مقدرتش أنزّل — جرّب تاني', c.count ? 'ok' : 'bad');
    };
  }
  paintCache();
  host.querySelectorAll('[data-lrate]').forEach((b) => {
    b.onclick = () => { if (llAudio) llAudio.playbackRate = Number(b.dataset.lrate); };
  });
  paintList();
}

function paintProg() {
  const p = $('llProg');
  if (!p) return;
  const n = LIB.filter((x) => done[x.id]).length;
  p.textContent = `سمعت ${n} من ${LIB.length}`;
}

function paintList() {
  const host = $('llList');
  if (!host) return;
  paintProg();
  const list = rows();
  if (!list.length) { host.innerHTML = '<p class="muted">مفيش مقاطع في الفلتر ده — جرّب «كلها».</p>'; return; }
  host.innerHTML = list.map((c) => `
    <div class="ll-row${cur === c.id ? ' on' : ''}" data-row="${c.id}">
      <button class="btn sm primary" data-play="${c.id}">▶ ${fmt(c.secs)}</button>
      <div class="ll-meta">
        <b>${esc(c.ar)}</b>
        <span class="muted" dir="ltr">${esc(c.en)}</span>
      </div>
      <button class="btn sm" data-done="${c.id}" title="علّم إنك سمعته">${done[c.id] ? '✓ سمعته' : 'علّم'}</button>
    </div>`).join('');
  host.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => open(b.dataset.play, true); });
  host.querySelectorAll('[data-done]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.done;
      if (done[id]) delete done[id]; else done[id] = Date.now();
      saveMarks(done);
      paintList();
    };
  });
}

function open(id, play) {
  const c = LIB.find((x) => x.id === id);
  if (!c) return;
  cur = id;
  paintList();
  const now = $('llNow');
  if (now) now.textContent = `${c.ar} · ${fmt(c.secs)}`;
  if (llAudio && play) {
    srcFor(c.url).then((src) => {
      llAudio.src = src;
      llAudio.play().catch(() => toast('المتصفح منع التشغيل — دوس ▶ على المشغّل', 'bad'));
    });
  }
  paintPanel(c);
}

function paintPanel(c) {
  const host = $('llPanel');
  if (!host) return;
  host.innerHTML = `
    <div class="card ll-panel">
      <div class="row gap wrap" style="align-items:center;justify-content:space-between">
        <b>${esc(c.ar)} <span class="muted" dir="ltr">${esc(c.en)}</span></b>
        <span class="pill">${fmt(c.secs)}</span>
      </div>
      <div class="mt" id="llQs"></div>
      <details class="mt">
        <summary class="muted" style="cursor:pointer">النص الكامل (افتحه بعد ما تحاول تسمع)</summary>
        <p class="muted mt" style="font-size:12px">ده نص القصة المنشور (ترجمة Vernon Jones، ١٩١٢) — مش تفريغ حرفي للتسجيل، بس نفس الكلام اللي بيتحكي.</p>
        <div class="ll-text" dir="ltr">${esc(c.text)}</div>
      </details>
      <p class="muted mt" style="font-size:12px">آخر جملة في القصة: <span dir="ltr">${esc(c.last)}</span></p>
    </div>`;
  paintQs(c);
}

function paintQs(c) {
  const host = $('llQs');
  if (!host) return;
  host.innerHTML = c.q.map((q, qi) => `
    <div class="ll-q" data-q="${qi}">
      <div class="ll-q-t">${qi + 1}. ${esc(q.q)}</div>
      ${q.s ? `<div class="ll-q-s" dir="ltr">${esc(q.s)}</div>` : ''}
      <div class="row gap wrap mt">
        ${q.o.map((o, oi) => `<button class="btn sm" data-a="${qi}:${oi}" dir="ltr">${esc(o.length > 90 ? o.slice(0, 88) + '…' : o)}</button>`).join('')}
      </div>
      <div class="ll-q-f muted mt" data-f="${qi}"></div>
    </div>`).join('');
  host.querySelectorAll('[data-a]').forEach((b) => {
    b.onclick = () => {
      const [qi, oi] = b.dataset.a.split(':').map(Number);
      const q = c.q[qi];
      const fb = host.querySelector(`[data-f="${qi}"]`);
      if (oi === q.a) {
        b.classList.add('primary');
        if (fb) fb.innerHTML = '<b>صح ✓</b>';
        if (!done[c.id]) {
          done[c.id] = Date.now();
          saveMarks(done);
          paintList();
        }
      } else {
        b.style.opacity = '0.55';
        if (fb) fb.innerHTML = `<b>لأ — الصح: </b><span dir="ltr">${esc(q.o[q.a].length > 90 ? q.o[q.a].slice(0, 88) + '…' : q.o[q.a])}</span>`;
      }
    };
  });
}

// ——— القطعة الطويلة: ٤ دقايق، سؤال تلخيص + مفردات ———
export function renderListenLong() {
  const host = $('llongCard');
  if (!host) return;
  host.innerHTML = `
    <div class="plan-head">
      <span class="plan-title">استماع طويل <em>Long-form</em></span>
      <span class="pill">${fmt(LONG.secs)} · ${LONG.text.split(/\s+/).length} كلمة</span>
    </div>
    <p class="muted">قصة كاملة في ٤ دقايق. اسمعها مرة واحدة من غير ما توقف، وبعدها احكيها في ٣–٤ جمل بالإنجليزي. هنعدّلك الأفكار اللي غطّيتها، وبعدها بص على المفردات اللي تحت.</p>
    <audio id="llongAudio" controls preload="metadata" src="${LONG.url}" style="width:100%"></audio>
    <div class="row gap wrap mt">
      <button class="btn sm" data-orate="0.9">0.9×</button>
      <button class="btn sm" data-orate="1">1×</button>
      <span class="pill" id="llongNow">${esc(LONG.ar)} · ${esc(LONG.en)}</span>
    </div>
    <div class="mt">
      <div class="ll-q-t">${esc(LONG.summary)}</div>
      <textarea class="input mt" id="llongSum" rows="4" dir="ltr" spellcheck="false" placeholder="The lion was sick… the fox… the stag…"></textarea>
      <div class="row gap wrap mt"><button class="btn sm primary" id="llongCheck">صحّح التلخيص</button></div>
      <div id="llongFb" class="mt"></div>
    </div>
    <details class="mt">
      <summary class="muted" style="cursor:pointer">النص الكامل</summary>
      <div class="ll-text" dir="ltr">${esc(LONG.text)}</div>
    </details>
    <div class="mt">
      <b>مفردات من القطعة</b>
      <div class="ll-vocab mt">
        ${LONG.vocab.map((v) => `
          <div class="ll-vrow">
            <button class="btn sm" data-say="${esc(v[0])}" title="اسمعها">🔊</button>
            <div class="ll-vbody"><b dir="ltr">${esc(v[0])}</b> <span class="muted">— ${esc(v[1])}</span>
              <div class="muted" dir="ltr" style="font-size:12px">${esc(v[2])}</div></div>
            <button class="btn sm ll-vadd" data-add="${esc(v[0])}" data-ar="${esc(v[1])}" data-ex="${esc(v[2])}">+ المحصلة</button>
          </div>`).join('')}
      </div>
    </div>`;

  host.querySelectorAll('[data-orate]').forEach((b) => {
    b.onclick = () => { const a = $('llongAudio'); if (a) a.playbackRate = Number(b.dataset.orate); };
  });
  host.querySelectorAll('[data-add]').forEach((b) => {
    b.onclick = () => {
      const row = addToBank({ en: b.dataset.add, ar: b.dataset.ar, example_en: b.dataset.ex, source: 'listening', category: 'استماع' });
      if (!row) { toast('مش عارف أضيفها', 'bad'); return; }
      b.textContent = '✓ في المحصلة';
      b.classList.add('primary');
      toast(`اتضافت «${b.dataset.add}» للمحصلة — هترجعلك في المراجعة`);
    };
  });
  host.querySelectorAll('[data-say]').forEach((b) => {
    // through speak(), so a word the app has a clip for plays the clip
    b.onclick = () => speak(b.dataset.say, 0.95);
  });
  const chk = $('llongCheck');
  if (chk) chk.onclick = checkSummary;
}

function checkSummary() {
  const el = $('llongSum');
  const fb = $('llongFb');
  if (!el || !fb) return;
  const v = (el.value || '').toLowerCase();
  if (v.trim().split(/\s+/).filter(Boolean).length < 12) {
    fb.innerHTML = '<span class="muted">اكتب ٣–٤ جمل على الأقل الأول (١٢ كلمة على الأقل).</span>';
    return;
  }
  const hit = [];
  const miss = [];
  LONG.keys.forEach(([k, ar]) => { if (v.includes(k)) hit.push(ar); else miss.push(ar); });
  const score = Math.round((hit.length / LONG.keys.length) * 100);
  fb.innerHTML = `
    <div class="ll-fb">
      <b>غطّيت ${hit.length} من ${LONG.keys.length} فكرة (${score}%)</b>
      <div class="mt"><span class="muted">اللي عندك:</span> ${hit.length ? hit.map((x) => `<span class="pill ok">${esc(x)}</span>`).join(' ') : '<span class="muted">ولا فكرة</span>'}</div>
      <div class="mt"><span class="muted">اللي ناقص:</span> ${miss.length ? miss.map((x) => `<span class="pill">${esc(x)}</span>`).join(' ') : '<span class="muted">مفيش — كملت كل الأفكار</span>'}</div>
      <p class="muted mt" style="font-size:12px">ده مش تصحيح لغة — ده بس يشوف الأفكار اللي حطّيتها في تلخيصك. لو عايز تصحيح جمل، حط تلخيصك في «الشات» واطلب تصحيح.</p>
    </div>`;
}

export function initListenLib() {
  renderListenLib();
  renderListenLong();
}
