/* The five realms, their levels, and the story. Speakers: jot, webster, amp, scrambler, narr, or a boss id.
   The story runs on one rule: when a word goes missing, the thing it names goes wrong. Every scene should do one of these:
   show what went wrong, bring the Scrambler closer, or send Jot to the next place. Pure jokes belong in LW.CHATS.
   foes: who can appear in the level. fresh: the enemy this level introduces. word: the magical word its boss is stuck with. */
(function (root) {
  const LW = root.LW = root.LW || {};

  LW.INTRO = [ // one picture each: see X.scenes in screens.js
    ['narr', 'Welcome to Avelore, a kingdom where words are magic. Spell a word, and it happens.'],
    ['narr', 'So spelling matters. One wrong letter can turn a BEAR into a PEAR, or BREAD into a BEARD.'],
    ['narr', 'The Wordsmiths look after Webster, a talking dictionary. He keeps the five words that hold Avelore together. If one goes missing, the thing it names goes wrong.'],
    ['narr', 'One Wordsmith hated spelling rules. He called himself the Scrambler. If he owned the five words, he could make any spelling correct.'],
    ['narr', 'So he cast a spell to steal them. Unfortunately, he spelled it wrong. The five words went flying across Avelore...'],
    ['narr', '...and one extra S landed on every Wordsmith in the room. Now they are all Swordsmiths. They make lovely swords. They cannot spell a thing.'],
    ['narr', 'Only one Wordsmith was missed: Jot, the newest apprentice, who was out getting the sandwiches.'],
  ];
  LW.OPENING = [
    ['jot', "I'm back! Who ordered the egg sandwich? And why can I hear hammering?"],
    ['webster', 'Jot! Someone has stolen my words!'],
    ['jot', 'All of them?'],
    ['webster', "Obviously not. We're having a conversation."],
    ['webster', 'Five of them. We must find them before the Scrambler does. And the others are all Swordsmiths now, so that makes you the last Wordsmith.'],
    ['jot', "But I can't even spell \"apprentice\"!"],
    ['webster', "Then we'll avoid that one. ALPHABET fell here, in Whisperwood, and the forest has gone wrong. Even the mushrooms are cross."],
    ['webster', 'A good word will put them right again. Try one on the mushroom behind you.'],
  ];

  LW.REALMS = [
    { id: 'whisperwood', name: 'Whisperwood', tag: 'ALPHABET is missing, so everything here is mixed up', boss: 'oak', word: 'alphabet',
      levels: [
        { name: 'The Mumbling Path', foes: ['mumblecap', 'glubb'], fresh: 'mumblecap', steps: 4,
          pre: [['jot', 'That tree is growing socks.'], ['webster', 'The forest lost ALPHABET, so now it is all mixed up.'], ['jot', 'Are the socks at least in pairs?'], ['webster', 'No, that one over there is in pears.']] },
        { name: 'Tanglefoot Trail', foes: ['mumblecap', 'glubb', 'rootle'], fresh: 'rootle', steps: 5,
          pre: [['jot', 'Now the roots are walking around. It keeps getting stranger.'], ['webster', 'Good! The stranger it gets, the closer we are to the word.'], ['jot', 'That one is winding up to hit us.'], ['webster', 'Then guard yourself, or finish it off before it swings.']] },
        { name: 'The Hushed Glade', foes: ['glubb', 'rootle', 'hushling'], fresh: 'hushling', steps: 5,
          pre: [['scrambler', "Well, well! If it isn't the apprentice, and my old frend Webster."], ['webster', '"Friend" has an I in it.'], ['scrambler', 'Not for long! When I find those words, it will have three! I just need to work out which tree has ALPHABET.'], ['jot', 'Is it the giant one with the teapots?'], ['scrambler', '...No. Goodbye!'], ['webster', 'Run, Jot!']] },
      ],
      bossPre: [['jot', 'Why is that tree staring at me?'], ['webster', "Perhaps you're barking up the wrong tree."], ['jot', "Please don't start."], ['webster', "It's the right tree, actually. ALPHABET is stuck in its branches and driving it mad. Shake it loose with long words!"]],
      bossPost: [['oak', 'Oh! I feel much better. Was I growing teapots?'], ['jot', 'A few.'], ['oak', 'How embarrassing. That word fell on my head, and I have not been myself since. Please, take it.'], ['webster', 'Excellent! Every great adventure begins with A.'], ['scrambler', 'Aha! I took a short cut! It was a pond! But now ALPHABET is... oh. You got here first.'], ['webster', 'One word safe. ECHO fell into the caverns. Quickly, before he looks at a map!']] },
    { id: 'caverns', name: 'The Echo Caverns', tag: 'ECHO is missing, so every sound comes back wrong', boss: 'serpent', word: 'echo',
      levels: [
        { name: 'Glimmer Steps', foes: ['shardlegs', 'echobat'], fresh: 'shardlegs', steps: 5,
          pre: [['jot', 'Hello!'], ['narr', '...yellow! ...jello! ...bellow!'], ['jot', 'Is it supposed to do that?'], ['webster', 'Not without ECHO. Follow the worst ones, and we will find it. Watch for frozen tiles, too. Use them in a word to thaw them.']] },
        { name: 'The Gravel Choir', foes: ['shardlegs', 'echobat', 'gravelgob'], fresh: 'gravelgob', steps: 5,
          pre: [['amp', 'Mister Ampersand, snail and salesman! I sell this & that.'], ['jot', 'Do you sell maps?'], ['amp', 'I sold my last one to a man in a tall hat. He took it & ran.'], ['webster', "The Scrambler! He's ahead of us!"], ['amp', 'He was holding it upside down.'], ['webster', "He's behind us."]] },
        { name: 'Geode Gallery', foes: ['echobat', 'gravelgob', 'geode'], fresh: 'geode', steps: 6,
          pre: [['narr', 'A miner shouts "Light!" and is hit by a small kite.'], ['webster', 'Strange echoes! We must be close.'], ['narr', 'Somewhere far below, a voice shouts, "Where is it? Is it loose?" There is a honk. The echo has sent a goose.'], ['jot', 'Was that the Scrambler?'], ['webster', 'Yes. Now it is the Scrambler and a goose.']] },
      ],
      bossPre: [['serpent', 'You shall not passssss!'], ['webster', "Careful. He's using too many S's."], ['jot', 'Is that really your biggest concern right now?'], ['webster', 'Fine. He has swallowed ECHO, and it is bouncing around inside him. Use strong words to crack those plates and get it out.']],
      bossPost: [['serpent', '*Hic!* Oh, that isss better. I thought it wasss a mint.'], ['webster', 'We got it!'], ['narr', '"We got it!"'], ['jot', 'Yes, we know.'], ['narr', '"Yes, we know."'], ['scrambler', 'Stop! That word is mine! I would have been here sooner, but there was a goose.'], ['webster', 'Two words safe. INK fell on the Forgotten Library. This way!']] },
    { id: 'library', name: 'The Forgotten Library', tag: 'INK is missing, so the books keep rewriting themselves', boss: 'ink', word: 'ink',
      levels: [
        { name: 'The Biting Stacks', foes: ['flapjacket', 'blotch'], fresh: 'flapjacket', steps: 5,
          pre: [['webster', "I love libraries. They're full of people like me."], ['jot', 'Books?'], ['webster', 'Intellectuals. But without INK, the writing will not stay where it was put.'], ['webster', 'Some of it is cursed, and will land on your tiles. Spend those before the number runs out.']] },
        { name: 'The Editing Room', foes: ['flapjacket', 'blotch', 'scritch'], fresh: 'scritch', steps: 6,
          pre: [['jot', 'This spellbook says to stir in two eggs and bake until golden.'], ['webster', 'And the cookbook?'], ['jot', 'It just turned a waiter into a frog.'], ['webster', 'The books are getting worse. INK must be near the middle.']] },
        { name: 'Quiet, Please', foes: ['blotch', 'scritch', 'overdue'], fresh: 'overdue', steps: 6,
          pre: [['scrambler', 'How do you have TWO of my words already? You are only an apprentice!'], ['jot', 'I look things up.'], ['webster', "I'm not crying. It's a damp library."], ['scrambler', "Well, this time I'm ahead of you! And this door says WAY OUT, so it must be a trick, and I shall go through it."], ['narr', 'The door says WAY OUT because it is the way out.']] },
      ],
      bossPre: [['ink', 'NO READING. NO WRITING. NO WHISPERING.'], ['jot', "But it's a library."], ['ink', 'NO POINTING THAT OUT.'], ['webster', 'INK has soaked right into it, and now it cannot stop writing rules. Read each edict before you spell.']],
      bossPost: [['ink', 'I may have been a little strict.'], ['jot', 'You gave me a fine for breathing.'], ['ink', 'You were breathing in the wrong section. Here, take your word.'], ['webster', "Now we're making quite an impression. Three words safe!"], ['scrambler', 'Fine! Keep it! I will get to ORDER first. The Shattered Kingdom, here I come!'], ['jot', 'Did he just tell us where the next one is?'], ['webster', 'He did. Bless him.']] },
    { id: 'kingdom', name: 'The Shattered Kingdom', tag: 'ORDER is missing, so nobody knows who is in charge', boss: 'king', word: 'order',
      levels: [
        { name: 'The Empty Gate', foes: ['vacant', 'fletch'], fresh: 'vacant', steps: 5,
          pre: [['jot', 'Those guards are guarding a sandwich.'], ['webster', 'Without ORDER, nobody knows what they are supposed to be doing.'], ['jot', 'So who is guarding the gate?'], ['webster', 'The cook. And he is very frightened.']] },
        { name: 'Rust Market', foes: ['vacant', 'fletch', 'clanker'], fresh: 'clanker', steps: 6,
          pre: [['amp', 'Special today! Nobody is in charge, so I now own the moat.'], ['jot', 'Has a man in a tall hat been here?'], ['amp', 'Yes! He says he is the new king. He went up to the castle & sat on the throne.'], ['webster', 'If he finds ORDER first, people might actually listen to him. Hurry!']] },
        { name: 'The Hall of Who', foes: ['fletch', 'clanker', 'whatsit'], fresh: 'whatsit', steps: 6,
          pre: [['scrambler', 'Bow before King Scrambler! I order everyone to find me that word!'], ['narr', 'Nobody moves. One guard waves.'], ['scrambler', 'Why does nobody follow my orders?'], ['jot', "Because there isn't any ORDER."], ['scrambler', '...I see the problem.']] },
      ],
      bossPre: [['king', 'I demand order!'], ['webster', "That's actually what we're here for."], ['king', 'Excellent! Two sandwiches and a lemonade.'], ['jot', 'Not that kind of order.'], ['webster', 'The word is stuck inside his crown. No wonder he is confused. Knock it loose!']],
      bossPost: [['king', 'I remember now! I am in charge!'], ['jot', 'Who was in charge before?'], ['king', 'A horse. The horse did very well, actually.'], ['webster', 'Four words safe. Only UTTER is left, out in the Silent Realm.'], ['jot', "That's odd. The Scrambler didn't turn up this time."], ['webster', "No. I don't like it when he thinks."]] },
    { id: 'silent', name: 'The Silent Realm', tag: 'UTTER is missing, so nobody can speak up', boss: 'voidkeeper', word: 'utter',
      levels: [
        { name: 'The Edge of the Page', foes: ['umbrel', 'garble'], fresh: 'umbrel', steps: 6,
          pre: [['jot', "It's so quiet here."], ['webster', 'That is because UTTER is missing. Nobody can say anything out loud. Dreadful! Finally, somewhere I can read in peace.'], ['jot', 'You ARE a book.'], ['webster', "It's called self-improvement."]] },
        { name: 'The Unsaid', foes: ['umbrel', 'garble', 'shush'], fresh: 'shush', steps: 6,
          pre: [['narr', 'A wizard waves a wand and whispers. A very small, very polite spark comes out.'], ['jot', "Their spells don't work here."], ['webster', 'You have to say a spell like you mean it, and they can barely say it at all. They need that word back, Jot.']] },
        { name: 'Where the Ink Ends', foes: ['garble', 'shush', 'nullmaw'], fresh: 'nullmaw', steps: 6,
          pre: [['scrambler', 'Psst! The last word is just up ahead. After you!'], ['jot', "You're not going to race us?"], ['scrambler', 'No, no. You go and get it. I will wait here.'], ['jot', 'Why?'], ['scrambler', 'No reason.'], ['webster', 'That was definitely a reason.']] },
      ],
      bossPre: [['webster', 'You know, I could get used to this pea...'], ['voidkeeper', 'ROOOOOOAR!'], ['webster', 'I spoke too soon. It has UTTER, and everybody\'s voices along with it!'], ['jot', "It's sealing my magic!"], ['webster', 'Ordinary words still work, and special tiles are stronger while the seal lasts.']],
      bossPost: [['voidkeeper', 'Sorry about the roar. I had everyone\'s voice at once. It was a lot.'], ['jot', 'You could try just saying hello.'], ['voidkeeper', '...hello.'], ['webster', 'Beautifully uttered.']] },
  ];

  /* Webster's own entries for the five words. One comes back with each boss. */
  LW.PAGES = [
    'ALPHABET, noun. Twenty-six letters who agreed to stand in a line. Nobody knows who asked them to.',
    'ECHO, noun. A sound that comes back. A sound that comes back. A sound that comes back.',
    'INK, noun. The only thing a pen, an octopus and I all have in common.',
    'ORDER, noun. Everything in its proper place. Also: two sandwiches and a lemonade.',
    'UTTER, verb. To say out loud. Not to be confused with the bottom of a cow.',
  ];
  LW.ALLFIVE = [
    ['webster', "That's all five!"],
    ['jot', 'ALPHABET, ECHO, INK, ORDER, UTTER. A, E, I, O, U... Webster, they start with the vowels!'],
    ['webster', 'Of course they do. Try saying anything without them.'],
    ['jot', 'Thnk y, Wbstr.'],
    ['webster', 'Exactly. Now we take them to the Last Page, where words are put back for good. Then your friends will be Wordsmiths again.'],
    ['scrambler', 'The Last Page, with all five words in one place? Thank you! That is all I was waiting for!'],
    ['jot', 'So THAT was the reason.'],
  ];

  LW.FINALE = {
    pre: [['scrambler', 'You found all my words! How thoughtful. Hand them over.'], ['jot', 'No.'], ['scrambler', "But when I'm finished, every word I invent will be a real word!"], ['jot', 'Even blorptastic?'], ['scrambler', 'Especially blorptastic!'], ['webster', 'Absolutely not.']],
    phases: [
      null,
      [['scrambler', 'Your letters look a bit tidy. Let me fix that!'], ['jot', 'Hey! I was using those!']],
      [['scrambler', 'I followed you through every one of those worlds, and I took notes! Anything those guardians did, I can do worse!'], ['webster', "Well, he's honest."]],
      [['scrambler', 'Enough! I will cast the spell that started all this! And this time I will spell it right!'], ['narr', 'He does not spell it right.'], ['scrambler', 'HLEP! PLEH! LEPH!'], ['webster', 'Now he is stuck inside his own spell, behind five locks. One for each of the five words.'], ['jot', 'Then open them!'], ['webster', 'I can only tell you what words mean, Jot. It takes a Wordsmith to spell them.']],
    ],
    post: [['scrambler', 'The spell! It is coming undnoe!'], ['jot', 'Undone?'], ['scrambler', "That's what I said!"], ['narr', 'The five words settle onto the Last Page, and stay there.'], ['scrambler', 'You could have left me in there.'], ['jot', 'You asked for help. You just spelled it wrong.'], ['scrambler', 'So... is "blorptastic" a word now?'], ['webster', 'No.']],
    restore: [
      ['whisperwood', 'With ALPHABET back, the trees of Whisperwood remember how to grow leaves. They keep the teapots, for guests.'],
      ['caverns', 'With ECHO back, the Caverns finally get it right. Get it right. Get it right.'],
      ['library', "With INK back, every story has its own ending again. It was the butler's twin. Webster says he knew it."],
      ['kingdom', 'With ORDER back, the guards guard the gate, the King runs the country, and the horse is very good at giving advice.'],
      ['silent', 'With UTTER back, somebody in the Silent Realm shouts "HELLO!" And everybody shouts back.'],
    ],
    end: [
      ['narr', 'And at home, one extra S falls off everybody, and the Swordsmiths are Wordsmiths again. They have a lot of questions, and four hundred swords.'],
      ['jot', "So I'm not the last Wordsmith any more."],
      ['webster', 'No. But when there was only one, I am glad it was you.'],
      ['narr', 'The Scrambler is sentenced to alphabetize the entire royal library.'],
      ['scrambler', 'How long will that take?'],
      ['webster', 'Depends. Do you know what comes after B?'],
      ['narr', 'And Jot is an apprentice no longer. The whole kingdom comes to see the newest Wordsmith get a badge.'],
      ['jot', "Does this mean I'm finally good at spelling?"],
      ['webster', "Let's not jump to conclusions."],
      ['jot', 'By the way, does anybody still want this egg sandwich?'],
      ['webster', 'Jot. No.'],
      ['narr', 'And so Jot and Webster set off together, to see what happens in the next chapter.'],
    ],
  };

  /* Short chats on the level map, for anyone who taps Webster. One list for each realm, and one for the last chapter. */
  LW.CHATS = [
    [
      [['jot', "What's your favorite letter?"], ['webster', 'I love all twenty-six equally.'], ['jot', 'Really?'], ['webster', "It's B. Don't tell the others."]],
      [['webster', 'Why did the pine tree get sent to bed early?'], ['jot', 'Why?'], ['webster', 'It was being knotty.'], ['jot', "I'm going to bed early."]],
      [['webster', 'Which word gets shorter when you add two letters?'], ['jot', 'I give up.'], ['webster', '"Short".'], ['jot', 'Short... er. Oh, no.']],
      [['jot', 'Do you think the others are all right?'], ['webster', 'They are Swordsmiths now. They have never been happier.'], ['jot', 'Can they still spell?'], ['webster', 'They spelled "sword" with a hammer.']],
      [['jot', 'A squirrel just barked at me.'], ['webster', 'And there is a dog up that tree, holding an acorn.'], ['jot', 'Should we help them?'], ['webster', 'They seem happy. Keep walking.']],
      [['jot', 'That tree is growing teapots.'], ['webster', 'Then it must be a tea tree.'], ['jot', 'I walked right into that one.'], ['webster', 'No, you walked into the birch.']],
    ],
    [
      [['webster', "Never take these rocks for granite."], ['jot', 'Was that your worst one?'], ['webster', "We're underground, Jot. There is always lower."]],
      [['jot', 'What do you call a snake that builds things?'], ['webster', 'A boa constructor.'], ['jot', 'You knew it!'], ['webster', "I'm a dictionary. I know all of them."]],
      [['jot', 'What if we get lost down here?'], ['webster', "We won't. I have an exit."], ['jot', 'Where?'], ['webster', 'Between "exist" and "exotic".']],
      [['jot', "I think there's an echo in here."], ['narr', '"I think there\'s a gecko in here."'], ['webster', 'There is, actually. It is on your hat.']],
    ],
    [
      [['jot', "This adventure story stops right before the end. 'And the butler was really...'"], ['webster', 'Really what?'], ['jot', 'It has lost its ending.'], ['webster', 'Now I have to save Avelore AND find out about the butler.']],
      [['jot', 'Is that book about glue any good?'], ['webster', "I couldn't put it down."]],
      [['jot', 'Why is that book shivering?'], ['webster', 'It lost its jacket.']],
      [['webster', 'I should warn you. The thesaurus lives here.'], ['jot', "Don't you get along?"], ['webster', 'We have had words. Then we had phrases, terms and expressions.']],
      [['jot', 'What do you read for fun?'], ['webster', 'Myself. The ending is a bit slow. Everything after X drags.']],
    ],
    [
      [['jot', 'Why is that horse wearing a crown?'], ['webster', "It's in charge now."], ['jot', 'Is it any good?'], ['webster', 'It says neigh to everything.']],
      [['jot', 'The guards here look so tired.'], ['webster', 'They work the knight shift.']],
      [['webster', 'I could be king, you know. I would do everything by the book.'], ['jot', 'You are the book.'], ['webster', 'Exactly.']],
      [['jot', 'What kind of sandwich do you think they were guarding?'], ['webster', 'A club sandwich. For protection.']],
    ],
    [
      [['jot', 'Why would the Scrambler just let us have the last word?'], ['webster', 'Nobody lets me have the last word.'], ['jot', 'I mean it, Webster.'], ['webster', 'So do I. Stay sharp.']],
      [['jot', '...'], ['webster', '...'], ['jot', 'This is nice.'], ['webster', 'It was.']],
      [['jot', "What's the longest word you know?"], ['webster', '"Smiles". There is a mile between the first letter and the last.']],
      [['jot', 'Can you whisper?'], ['webster', 'Of course. I use very small print.']],
      [['jot', 'Do you ever run out of things to say?'], ['webster', 'I have 105,364 words, Jot. I have not even started.']],
    ],
    [
      [['jot', 'Are you nervous?'], ['webster', 'A little. My pages are shaking.'], ['jot', "That's me. I'm holding you."]],
      [['jot', 'What if I spell something wrong?'], ['webster', "Then we'll call it a new word, and run."]],
      [['jot', 'Why does he hate spelling so much?'], ['webster', 'He came last in every spelling bee. Once he lost to an actual bee.'], ['jot', "That's a bit sad."], ['webster', 'It is. The bee was very gracious about it.']],
    ],
  ];

  /* Now and then Webster says one of these after a fight. It never stops the game. */
  LW.PUNS = [
    'Well said. Literally.', 'You really have a way with words.', 'They were lost for words. You found them first.', 'That was a textbook win. I would know.', "I'd give you an A. And twenty-five other letters.",
    'You certainly spelled that out for them.', "I'm not crying. My ink is running.", 'And that is the end of that sentence.', "They didn't see that one coming. It was silent, like the K in \"knight\".", 'Word to the wise: duck next time.',
    'You passed that spell check.', "Let's turn the page on that one.",
  ];

  /* Notes found on the way. Saves remember them by number, so change the words but keep the order. */
  LW.NOTES = [
    'A signpost reads THIS WAY. It is pointing at itself.',
    'A scarecrow holds a sign that says "SCARE". The crow is reading it.',
    'A row of tiny doors, each with a tiny bell. You ring one. Something inside shouts, "Wrong door!"',
    'Someone has tried to draw a bird from memory. It has five legs. They did their best.',
    'A bench. Carved on it: RESIRVED FOR THE SCRAMBLER.',
    'A well that answers questions, but only with "maybe".',
    'A letter, never sent. "Dear Spelling, it is not me, it is you. Yours trooly, the Scrambler."',
    'A sign says BEWARE OF THE BEAR. Someone has changed it to PEAR. There is a pear. It looks angry.',
    'A child\'s alphabet, painted on a wall. Q has been moved to the front. There is a note: "MUCH BETTER. - S."',
    'A broom. It is a very good broom. You feel at home for a moment.',
  ];

  /* Definition puzzles. The answer is always a common word. */
  LW.CLUES = [
    ['candle', 'A stick that is afraid of birthdays.'], ['bridge', 'A road that is brave about water.'], ['shadow', 'Copies everything you do, but flatter.'], ['teacher', 'Knows the answer and asks you anyway.'],
    ['island', 'Land that wanted some time alone.'], ['pocket', 'A small room in your trousers.'], ['ladder', 'Stairs that fold up and go home.'], ['garden', 'Where vegetables are kept until they are ready.'],
    ['mirror', 'The only one who always looks at you.'], ['pirate', 'Wants your treasure. Talks to a parrot.'], ['winter', 'When the snowmen come out.'], ['castle', 'A very large house with trust issues.'],
    ['orange', 'A fruit that is also a color, or the other way round.'], ['museum', 'Old things live here, and you may not touch them.'], ['button', 'Goes through the hole all day long.'], ['blanket', 'Keeps you warm and keeps monsters out.'],
    ['thunder', 'Lightning, but late.'], ['kitchen', 'Where everyone stands at a party.'], ['picture', 'Worth a thousand words, which seems high.'], ['feather', 'A bird has thousands and misses none of them.'],
    ['giant', 'Has to buy shoes by the boat.'], ['spoon', 'A fork that gave up fighting.'], ['clock', 'Has hands but never waves.'], ['piano', 'Eighty-eight teeth, and it lets you poke them.'],
    ['honest', 'What you are when you admit you ate it.'], ['secret', 'Something you tell one person at a time.'], ['yawn', 'You may do this now that you have read the word.'], ['tomorrow', 'When everyone plans to clean their room.'],
    ['homework', 'A dog\'s favorite meal, supposedly.'], ['umbrella', 'You own three and can find none.'], ['elephant', 'Never forgets. Has a trunk, never packs it.'], ['midnight', 'When carriages turn into pumpkins.'],
  ];
})(typeof window === 'undefined' ? globalThis : window);
