// Story mode: who meets whom, what they say about it, and how it all ends. Only words live here; js/scenes.js acts them out.
//
// fights: [rival, place, what the rival says, what our hero says back].
// end: the scene with the narrator. Each line is "who/acting Words". who: g the narrator, m our hero, o nobody (just the page).
//   acting: a state (win, hurt, dizzy, crouch, walk...) or !move, with +acting after it for the other one. *thing adds an effect.
(function (root) {
  const B = root.FTB = root.FTB || {};
  B.TALES = {
    red: { title: 'Little Red and the Very Long Walk', start: 'Once upon a time, a girl set out for Grandma’s with a basket. It was a ten minute walk.', dare: 'My grandma has read this book. She says you’re mean to wolves.', fights: [
      ['duck', 'village', 'Are you going to call me ugly too?', 'I was going to ask for directions.'],
      ['goldie', 'bears', 'That basket looks about my size.', 'It’s my grandma’s size. Step back.'],
      ['queen', 'forest', 'An apple, dear? You carry so many snacks.', 'I don’t take fruit from people with a cape.'],
      ['ginger', 'gingerbread', 'You’ll never get me into that basket!', 'There’s a gap between the jam and the baguette.'],
      ['wolf', 'cottage', 'What a big basket you have.', 'All the better to hit you with. We’ve done this bit.']],
      end: ['g And so Little Red learned never to stray from the path.', 'm I learned to aim for the nose.', 'g/hurt That is NOT the moral. The moral is about strangers.', 'm/crouch Are you a stranger?', 'g ...I suppose I am. Nobody has ever asked.', 'm/win Then you’d better come to Grandma’s. She made pies.', 'g/win+win Well. Perhaps ONE pie. For research.'], last: 'Grandma won the pie eating contest. Nobody was surprised.' },
    wolf: { title: 'The Wolf Who Cried “Rematch!”', start: 'Once upon a time, there was a wolf. He would like it known he was hungry, not bad.', dare: 'You wrote “bad” next to my name. Next to “big”! I was a PUP!', fights: [
      ['goldie', 'forest', 'Your ears are too big. Your teeth are too big.', 'Finally! Somebody who’s done the reading.'],
      ['humpty', 'village', 'I warn you. I’ve had a breakable childhood.', 'I like mine scrambled.'],
      ['ginger', 'gingerbread', 'A fox tried this. It did not end well for one of us.', 'For the fox?', ],
      ['red', 'cottage', 'You’re wearing her bonnet. AGAIN.', 'It’s a good bonnet! It breathes!'],
      ['pigs', 'village', 'Go away! We are one tall, normal man!', 'You smell like three breakfasts.']],
      end: ['g And the wicked wolf was never seen again.', 'm I’m right here.', 'g It is an EXPRESSION. You were meant to be a warning.', 'm/lose I wanted to be a baker.', 'g ...You what?', 'm/!L1 I’m very good at the huffing. It’s mostly soufflés now.', 'g/win+win *sparkle Page forty. “The wolf opened a small shop.” Oh, that IS nice. Don’t tell anyone I said so.'], last: 'The shop is called Little Pig, Let Me In. It has very good reviews.' },
    humpty: { title: 'Humpty Dumpty Gets Back Up', start: 'Once upon a time, an egg sat on a wall. It is important to ask who put him up there.', dare: 'You put an EGG on a WALL. You knew. You KNEW.', fights: [
      ['ginger', 'gingerbread', 'You’re an ingredient, you know.', 'So are you, biscuit boy.'],
      ['giant', 'castle', 'Ooh. One egg. Mum! We’re having an omelette!', 'You’ll need more than a whisk.'],
      ['fairy', 'ballroom', 'I could turn you into something less breakable, dear.', 'I’m not broken. I’m experienced.'],
      ['jack', 'beanstalk', 'My hen would love you.', 'Tell your hen I’m not her type.'],
      ['queen', 'castle', 'Fall, little egg. It’s what you’re for.', 'ALL your horses. ALL your men. And not ONE brought glue.']],
      end: ['g Humpty Dumpty had a great fall—', 'm/!spF Had a great WIN.', 'g/hurt It doesn’t scan! “Win” does not rhyme with “wall”!', 'm Neither does “again”. You got away with that for years.', 'g ...Nobody has ever mentioned that.', 'm/crouch I’ve had a lot of time on my back to think.', 'g/win+win Very well. “Humpty Dumpty got up off the floor.” Go on. Off you go.'], last: 'He bought the wall. He sits next to it now.' },
    ginger: { title: 'Run, Run, As Fast As You Like', start: 'Once upon a time, a biscuit jumped out of an oven. The recipe did not mention this.', dare: 'Ha! You can’t catch me, I’m— wait. You’re holding a tea cup. Put it DOWN.', fights: [
      ['duck', 'village', 'Bread?', 'I am NOT bread. Take that back.'],
      ['red', 'forest', 'You’d fit so nicely next to the jam.', 'I knew it. It’s always the quiet ones.'],
      ['pigs', 'village', 'Is he made of gingerbread? Can one BUILD with it?', 'Can one EAT it, he means. I heard your tummy.'],
      ['wolf', 'forest', 'I’m on a diet. I’m only looking.', 'You’re dribbling on my shoe.'],
      ['giant', 'castle', 'Biscuit.', 'That’s it? No rhyme? Just “biscuit”?']],
      end: ['g And then the fox ate him. The end.', 'm/!spF There isn’t a fox! I checked! I ran round the whole book!', 'g/lose There is always a fox, dear. It’s a very sad book.', 'm What if there wasn’t?', 'g Then you’d just... keep running. For ever. Where’s the ending in that?', 'm/win That IS the ending! That’s the BEST ending!', 'g/win+!spF *crumbs He ran, and he ran, and nobody caught him. ...I’ve got crumbs in my eye. It’s crumbs.'], last: 'He is still running. He sends postcards.' },
    queen: { title: 'The Fairest Fight of All', start: 'Once upon a time, a queen asked her mirror a question. She has never once liked the answer.', dare: 'Mirror, mirror. Who wrote this DREADFUL dialogue?', fights: [
      ['duck', 'forest', 'We could be ugly together!', 'I have never been so insulted by a bird.'],
      ['red', 'forest', 'Apples again? Do you know any other fruit?', 'I had a phase with pears. We don’t discuss it.'],
      ['goldie', 'castle', 'This throne is too hard. This one is too— ooh.', 'Get. Off. My. Chair.'],
      ['jack', 'beanstalk', 'Nice mirror! Is it heavy? Does it fit in a sack?', 'Guards! ...I must get some guards.'],
      ['fairy', 'ballroom', 'I could soften that jawline, dear.', 'And I could soften your landing.']],
      end: ['g The wicked queen danced in red-hot shoes until—', 'm I beg your pardon?', 'g It is a very old story. It was a different time.', 'm/!spN Mirror, mirror, tell her what I think of “wicked”.', 'g/hurt ...It’s rather rude, your mirror.', 'm I only ever wanted somebody to say I looked nice.', 'g/win+win *sparkle Oh, my dear. That’s a lovely cape. There. Was that so hard, mirror?'], last: 'The mirror now says “You, obviously” before she’s finished asking.' },
    fairy: { title: 'The Fairy Godmother’s Bad Wand Day', start: 'Once upon a time, a fairy granted wishes. The paperwork was enormous.', dare: 'I could give you a lovely makeover, dear. It’s only meant to last till midnight.', fights: [
      ['ginger', 'gingerbread', 'I wish to never be eaten!', 'Granted! Probably! What’s that smell?'],
      ['jack', 'beanstalk', 'I wish for infinite money.', 'That’s not a wish, dear. That’s a robbery.'],
      ['duck', 'forest', 'Could you make me pretty?', 'Oh, sweetheart. Give it about seventy per cent of a fight.'],
      ['rumpel', 'ballroom', 'I ALSO do deals. My prices are clearer.', 'You asked for a BABY, dear.'],
      ['queen', 'ballroom', 'Your magic wears off at midnight. How embarrassing.', 'So does your make-up.']],
      end: ['g And the fairy godmother waved her wand, and all was well.', 'm All WHAT was well? I turned a duke into a gate.', 'g/hurt We don’t put that in the BOOK, dear.', 'm/lose I’m not very good at this, am I?', 'g You are terrible. You’ve also never once said no to anybody.', 'm/!spN *sparkle Would YOU like a wish?', 'g/win+win ...A cup of tea. That somebody else made. Oh! It’s got a pumpkin in it. It’s perfect.'], last: 'The duke is much happier as a gate. He meets so many people.' },
    jack: { title: 'Jack and the Five-Finger Discount', start: 'Once upon a time, a boy swapped a cow for beans. He insists this was “investing”.', dare: 'Nice quill. Is it for sale? It’s about to be mine.', fights: [
      ['duck', 'village', 'Are you here to steal my egg?', 'Depends. Is it gold?'],
      ['goldie', 'bears', 'You break in through the WINDOW? How common.', 'You ate their breakfast and went to SLEEP.'],
      ['rumpel', 'forest', 'I spin straw into gold, you know.', 'Go on. I’ll hold the bag.'],
      ['queen', 'castle', 'Return my crown and I shall let you run.', 'What crown? Oh, THIS crown. It’s a hat.'],
      ['giant', 'castle', 'You took my hen. And my harp. And my SLIPPERS.', 'They were on the way out!']],
      end: ['g And Jack was very sorry for everything he had stolen.', 'm Was he? What did he say? Was it good?', 'g/hurt Where is my quill?', 'm What quill?', 'g It is behind your ear.', 'm/lose ...Old habits. Here. I got you something as well. I PAID for it.', 'g/win+win *sparkle A bean. You bought me a bean. That is the silliest— I’ll fetch a pot.'], last: 'He gave back the hen. She came home with him again.' },
    giant: { title: 'Fee, Fi, Fo, Fine, I’ll Do It Myself', start: 'Once upon a time, a giant lost his hen. Nobody ever asks how the GIANT feels.', dare: 'You’re very little to be so bossy. My mum’s bossy. She’s forty feet tall.', fights: [
      ['duck', 'beanstalk', 'You are the biggest thing I have ever seen.', 'I’m the small one! Mum says I’ll grow!'],
      ['humpty', 'castle', 'Do NOT say it.', '...Omelette.'],
      ['pigs', 'village', 'Three storeys! Finally, somebody my height!', 'I live in a bigger house than you.'],
      ['fairy', 'ballroom', 'Would you like to be a sensible size, dear?', 'I AM a sensible size. Everything else is wrong.'],
      ['jack', 'beanstalk', 'You’ll never catch me! You couldn’t last time!', 'You live down ONE ladder, Jack.']],
      end: ['g And the giant fell down, and that was the end of him.', 'm Mum says that’s a horrible thing to write.', 'g/hurt Your mother... has read this?', 'm/!spN She’s reading it now. Over your shoulder.', 'g/dizzy *quake ...Good evening, madam.', 'm/crouch She wants to know why nobody ever says sorry to me.', 'g/win+win The giant got his hen back. And a card. Signed by everybody. ESPECIALLY Jack.'], last: 'Jack visits on Sundays. He is searched at the door.' },
    goldie: { title: 'Goldilocks Tries Everything Once', start: 'Once upon a time, a girl walked into somebody else’s house. The door was open. It was an open sort of door.', dare: 'This narrator is too long. This narrator is too loud. Is there a third one?', fights: [
      ['pigs', 'village', 'This house is BRICK. You can’t break a chair in here.', 'Is that a dare?'],
      ['ginger', 'gingerbread', 'This whole house is edible and you’ve picked ME?', 'I’m working through a list.'],
      ['jack', 'beanstalk', 'You’re giving burglars a bad name.', 'I’m not a burglar. I’m a REVIEWER.'],
      ['giant', 'castle', 'Who’s been sleeping in MY bed?', 'It had its own weather. Two stars.'],
      ['wolf', 'forest', 'That was my porridge. I was having a lovely disguise and some porridge.', 'It was lumpy, Grandma.']],
      end: ['g And Goldilocks ran away and never came back.', 'm We went back on Tuesday. We go every Tuesday.', 'g/hurt You WHAT? You broke their chair!', 'm They taught me to fix it. Baby Bear held the nails.', 'g But then... what did you LEARN?', 'm/crouch That it was never about the porridge. They just always leave me a bowl.', 'g/lose+win Four bowls. I’ll have to redraw the table. ...It’s just right. Drat.'], last: 'The chair is now the third best chair. She checked.' },
    pigs: { title: 'One Perfectly Normal Man', start: 'Once upon a time, there were three little pigs. For legal reasons, there is one tall man.', dare: 'Hello, madam. I am here on behalf of the... Man Council.', fights: [
      ['humpty', 'village', 'Your coat is oinking.', 'It’s... a very fresh coat.'],
      ['red', 'cottage', 'What big ears you have, sir. All six of them.', 'I moisturise.'],
      ['rumpel', 'forest', 'Straw? You BUILT with it? I make GOLD out of that!', 'NOW he tells us!'],
      ['jack', 'beanstalk', 'Evening, gents.', 'GENT. One gent. Singular.'],
      ['wolf', 'village', 'Little pig, little pig, little pig.', 'He’s counting us! Nobody move!']],
      end: ['g And the third little pig lived safely in his house of bricks.', 'm And the other two?', 'g/hurt Oh. Well. It’s about planning ahead, you see. They were— they were a lesson.', 'm/hurt We’re a FAMILY.', 'g It doesn’t say so. I should have said so. Why didn’t I say so?', 'm/win+walk You could write it now. We’ll wait. We’re very patient, for one man.', 'g/win+win “And there was room for everybody.” There. Take the coat off, dears. It’s boiling.'], last: 'The coat is now a tent. The wolf has asked to borrow it.' },
    rumpel: { title: 'What’s-His-Name’s Big Day', start: 'Once upon a time, there was a little man whose name nobody could guess. It is on the cover of this chapter.', dare: 'Three guesses, Narrator. What’s MY name? ...You WROTE it? That’s cheating!', fights: [
      ['duck', 'forest', 'Is it Quackers?', 'Why would it be Quackers.'],
      ['pigs', 'village', 'Is it... Kevin, sir?', 'I was Kevin for a week once. It didn’t take.'],
      ['jack', 'beanstalk', 'Whatever your name is, your wallet says “Property of Jack”.', 'Give. That. BACK.'],
      ['giant', 'castle', 'I shall call you Lunch.', 'That one hurts, actually.'],
      ['fairy', 'ballroom', 'Is it Rumpelstiltskin, dear? It’s on your invitation.', 'WHO KEEPS PUTTING IT ON THINGS?']],
      end: ['g And in his rage, he tore himself in two.', 'm/hurt I’m sorry, he did WHAT?', 'g It’s in the original. Page four. There’s a picture.', 'm/!cH That’s HORRIBLE. All I did was ask people to learn my NAME!', 'g/lose ...Yes. I do see how that sounds.', 'm Say it, then. Properly. Nobody ever does.', 'g/win+win *sparkle Rumpelstiltskin. It’s a good name. I was quite proud of it, when I thought of it.'], last: 'He has it on a mug now.' },
    duck: { title: 'The Ugly Duckling Has Had Enough', start: 'Once upon a time, everyone was unkind to a duckling. He has been making a list.', dare: 'You named me UGLY. It’s the first word. I was an EGG.', fights: [
      ['ginger', 'village', 'You’re not ugly. You’re just undercooked.', 'You’re made of BISCUIT.'],
      ['wolf', 'forest', 'Mmm. Duck.', 'Good advice. You should.'],
      ['humpty', 'village', 'It’s what’s inside the shell that counts.', 'That’s the nicest— why are you putting your fists up?'],
      ['goldie', 'bears', 'This duck is too grey.', 'I’m going to remember you said that.'],
      ['queen', 'castle', 'Mirror, mirror— oh, take it away.', 'You’re going to want to look again in a minute.']],
      end: ['g And he grew into a beautiful swan, so everyone was nice to him.', 'm/hurt So they were only nice because I got pretty?', 'g/hurt No! Well. Yes. Oh, that’s dreadful. Is that what it says?', 'm It’s what it’s ALWAYS said.', 'g I’m a goose, you know. I wasn’t exactly a swan myself.', 'm/crouch ...I think you’ve got nice feathers.', 'g/win+win *feathers “Once upon a time, there was a duckling. He was quite all right to begin with.”'], last: 'He still goes grey on weekends. It’s comfier.' },
    hansel: { title: 'Hansel & Gretel Go Out for Dinner', start: 'Once upon a time, two children were lost in the woods. The woods have asked for them to be collected.', dare: 'Are you made of anything? Just asking. She’s asking.', fights: [
      ['ginger', 'gingerbread', 'Oh no. Oh no no no. It’s THEM.', 'Dibs on the buttons!'],
      ['pigs', 'village', 'Bricks! It’s made of BRICKS, you little monsters!', 'He licked it to check.'],
      ['duck', 'forest', 'I ate your trail. I thought it was a buffet.', 'That was our way HOME.'],
      ['queen', 'forest', 'You look hungry, children.', 'We’ve done an apple lady before. She fitted in the oven.'],
      ['wolf', 'cottage', 'Two for the price of one!', 'She bites as well.']],
      end: ['g And they went home to their father, who had left them in the woods.', 'm Why?', 'g/hurt Well, there wasn’t enough bread, and— hm.', 'm/crouch So why would we go BACK there?', 'g ...I have been telling this for three hundred years and not one person has asked me that.', 'm Have you got any bread?', 'g/win+win I’ve got a whole loaf. And a spare room. Wipe your feet. Do NOT eat the door.'], last: 'They ate the door.' },
    hatter: { title: 'Six O’Clock Again', start: 'Once upon a time it was six o’clock. Once upon a time it was six o’clock. Once upon a—', dare: 'Mother! You’re late! Or early! Sit! There’s no room! Have some room!', fights: [
      ['duck', 'teagarden', 'Is this seat taken?', 'All of them are! By nobody! Mind his feet!'],
      ['goldie', 'teagarden', 'This tea is too cold.', 'It’s been six o’clock since Tuesday!'],
      ['humpty', 'teagarden', 'We’re from neighbouring books, you know.', 'Then you’ll know why a raven is like a writing desk!'],
      ['rumpel', 'forest', 'Guess my name!', 'TEAPOT! ...Was I close?'],
      ['queen', 'castle', 'Off with his— no. That is a different queen.', 'You’ve all got the same hat on underneath!']],
      end: ['g And the Hatter— you’re not even one of MINE. You’re from another book entirely!', 'm/win I came for tea and nobody stopped me!', 'g/hurt How long have you BEEN in here?', 'm What time is it?', 'g Six o’cl— oh, for goodness’ sake.', 'm/!spF Have a cup! It’s your un-birthday! I checked! It’s nearly always your un-birthday!', 'g/win+win *confetti ...Nobody has ever thrown me a party. Not even an un-one. Pour, then.'], last: 'It is now five past six. Everyone is being very brave about it.' },
    pinocchio: { title: 'Pinocchio Tells the Whole Truth', start: 'Once upon a time, there was a puppet who never told a lie. (creeeak)', dare: 'I’m not scared of you. (creeeak) I’m not! (CREEEAK) Cricket, make it stop.', fights: [
      ['pigs', 'village', 'Sticks! I had a house made of him!', 'I’m not related to that house. (creeeak)'],
      ['wolf', 'forest', 'I don’t eat wood.', 'I taste awful. That one’s true! Look! It didn’t grow!'],
      ['fairy', 'ballroom', 'You wished to be a real boy, dear.', 'And you said “close enough”!'],
      ['giant', 'castle', 'Toothpick.', 'I’ll have you know I’m a DESK. (creeeak)'],
      ['rumpel', 'forest', 'Let’s make a deal. What’s your name?', 'Kevin. (creeeak) KEVIN. (CREEEAK)']],
      end: ['g And because he was good, he became a real boy.', 'm I don’t want to be. (...)', 'g Your nose. It didn’t move.', 'm I know. I’ve got a Cricket and strings that don’t work and a really long reach. I LIKE it.', 'g/lose But that was the whole point of the story. That you’d be real.', 'm/crouch I was talking to you the whole time. How real did you want?', 'g/hurt+win I’m not crying. (creeeak) ...That was MY nose? That was the CHAIR.'], last: 'The Cricket wrote this bit. It is all true.' },
    medusa: { title: 'Medusa Would Like a Quiet Garden', start: 'Once upon a time, a lady lived alone with her statues. People keep visiting. Then they keep staying.', dare: 'You’re wearing spectacles. Clever. I’ll wait until you clean them.', fights: [
      ['jack', 'beanstalk', 'Are any of these statues valuable?', 'The one by the gate said that.'],
      ['queen', 'castle', 'My mirror and I would like a word.', 'Oh, NOW you bring a mirror.'],
      ['goldie', 'bears', 'Your hair is too bitey.', 'They’re called Susan, Margaret, and the others.'],
      ['giant', 'castle', 'You’d make a nice garden gnome.', 'I was about to say that to you.'],
      ['pinocchio', 'village', 'You can’t turn ME to stone! I’m wood!', 'Shall we see what happens? I’m curious.']],
      end: ['g And a brave hero— look, you’re Greek. You’re in the wrong section.', 'm I got lost. Nobody would look at me to give directions.', 'g/hurt+lose Oh. No. I don’t suppose they would.', 'm You’re looking at me now.', 'g/crouch Bifocals, dear. Everything’s a bit of a blur. You’ve got kind eyes, I think. Or two plates.', 'm/hurt ...That’s the nicest thing anyone’s said to my face.', 'g/win+win *sparkle “She had many friends, and some of them were not statues.” Hello, Margaret.'], last: 'She has taken up knitting. The snakes have very small hats.' },
    goose: { title: 'Mother Goose Does It Properly', start: 'Once upon a time, I decided that if you want a thing done well, you fight it yourself.', dare: '', fights: [
      ['red', 'cottage', 'You said I had to stay on the PATH!', 'And did you? You did not. Sit down.'],
      ['humpty', 'village', 'Couldn’t put me together again? Did you even TRY?', 'It had to rhyme, dear. I’m sorry about the wall.'],
      ['duck', 'forest', 'Still writing “ugly”?', 'I crossed it out. Look. In pen.'],
      ['hatter', 'teagarden', 'Mother! It’s your un-birthday!', 'You are not in my book. HOW are you in my book?'],
      ['wolf', 'storybook', 'Admit it. I’m your favourite.', 'I don’t have favourites. (It’s you. Don’t tell the pigs.)']],
      end: ['g And so she put down her pen, and closed the book, and that was that.', 'm Are you coming to bed? It’s gone midnight. You’ve been doing the voices again.', 'g I have NOT been doing the voices.', 'm You did the wolf. I heard the wolf from the kitchen.', 'g/lose They don’t do as they’re told any more, dear. None of them.', 'm/win Good. That’s how you know they’re finished.', 'g/win+win *feathers ...Oh. So it is. Goodnight, you dreadful lot. Same time tomorrow?'], last: 'They all lived. Happily, mostly. Ever after, so far.' }
  };
  // What the narrator says at the start of each chapter. She has less patience every time.
  B.PATIENCE = [
    ['Chapter one. Nice and gentle. I’m sure they’ll get along.', 'Chapter one. They meet, they chat, they share a sandwich.', 'We begin. Do keep your elbows in.'],
    ['Chapter two. That was a misunderstanding. THIS one is friendly.', 'Well, that certainly wasn’t in the original story.', 'Chapter two. I had a lovely picnic planned here.'],
    ['Do you have any idea how long these stories took to write?', 'Chapter three. I have stopped drawing the picnics.', 'By hand. With a FEATHER. And this is what you do with it.'],
    ['I’m running out of patience. And ink.', 'Chapter four. I’m writing “sigh” in the margin. Sigh.', 'I could have been a librarian. It’s so QUIET there.'],
    ['Last chapter. Then somebody and I are going to have a little talk.', 'Chapter five. Fine. FINE. Get it out of your systems.', 'I am going to put the kettle on, and then I am going to put a STOP to this.']];
  // Found scribbled in the margins, in red ink. Whose handwriting is that?
  B.SCRIBBLES = ['He was supposed to be a LESSON', 'who keeps moving the wall??', 'less biting. MORE morals.', 'I can see you, you know', 'this used to be about sharing', 'ask the wolf about the bonnet', 'buy more ink. and a bigger pen.', 'they never read the last page', 'white feathers on the desk again. must sweep.', 'if they do this once more I’m going in there myself', 'too many ducks?', 'be nice to the egg', 'why is nobody asleep yet', 'draft 9. they are STILL fighting.', 'I did all the voices for this'];
  // The hidden chapter, once three different stories have been spoiled.
  B.FINALE = { intro: ['o Three stories. THREE. And not one of them ended the way I wrote it.', 'o No. Stop turning the page. I am closing the book.', 'g/walk+hurt *quake Right. Here I am.', 'g My name is Mother Goose. I wrote every one of you.', 'g The basket. The wall. The beans. I did ALL the voices.', 'm %dare', 'g/!H+block If you want a happy ending, you’re going to have to go through me.'],
    end: ['g/dizzy+win ...Oh. Oh my. I’m on the FLOOR of my own BOOK.', 'm Are you all right?', 'g/hurt Three hundred years, and nobody has ever asked me that either.', 'g/idle You’ve all got rather good at this. I didn’t write that. You did that yourselves.', 'm/crouch So how does it end?', 'g/win+win *confetti However you like, dear. Here. You take the pen for a bit. I’m going to have a go at being IN it.'], last: 'And that is how Mother Goose joined the fight.' };
  // The thirty stars.
  // How clever the rivals are in story mode, by difficulty (see B.skill): the first chapter, how much each chapter adds, and the last fight.
  B.CLIMB = { start: [-.8, .1, .95], step: [.18, .17, .16], boss: [-.2, .5, 1.3] };
  B.PICK = B.ROSTER.slice().sort((a, b) => { const n = k => B.FIGHTERS[k].secret ? 99 : B.FIGHTERS[k].locked || 0; return n(a) - n(b); });      // the picking page: open ones first, then in the order they unlock
  B.GOALS = [...B.ROSTER.map(id => ({ k: 'T-' + id, tale: id })), { k: 'finale', name: 'Have words with the narrator', hint: 'Finish three different stories, then win the hidden chapter' }, { k: 'normal', name: 'A proper page-turner', hint: 'Finish any story on Normal' }, { k: 'hard', name: 'Not for bedtime', hint: 'Finish any story on Hard' },
    { k: 'perfect', name: 'Not a scratch', hint: 'Win a chapter without being hurt' }, { k: 'combo', name: 'Run-on sentence', hint: 'Land a combo of 5 hits' }, { k: 'happy', name: 'Happy Ending', hint: 'Win a chapter with your ultimate' }, { k: 'close', name: 'Plot twist', hint: 'Win a chapter with almost no health left' }, { k: 'escape', name: 'Unhand me', hint: 'Break free of 3 slams' }, { k: 'counter', name: 'How rude to interrupt', hint: 'Land 10 counter hits' },
    { k: 'tour', name: 'Seen the pictures', hint: 'Win a fight in each of the 9 open places' }, { k: 'cast', name: 'Does all the voices', hint: 'Win a fight with 8 different fighters' }, { k: 'tough', name: 'Read ahead', hint: 'Win a Quick Fight on Hard' }, { k: 'weather', name: 'Mind your head', hint: 'Win a Quick Fight with hazards on' }];
})(typeof window !== 'undefined' ? window : globalThis);
