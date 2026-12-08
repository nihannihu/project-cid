import type { DiscoveredClue, ExhibitId } from '../../store/officeStore';
import type { VoiceProfileId } from '../../engine/audio/voiceDramaEngine';

export interface InterrogationStatement {
  id: string;
  claim: string;
  pressReply: string;
  contradictionExhibits: ExhibitId[];
  crackReply: string;
  wrongExhibitReply: string;
}

export interface InterrogationSuspect {
  id: 'rohan' | 'suresh' | 'devendra' | 'kavita' | 'nikhil';
  name: string;
  age: number;
  berth: string;
  role: string;
  voiceProfile: VoiceProfileId;
  coverImage: string;
  openingStatement: string;
  statements: InterrogationStatement[];
  confessionSummary: string;
  unlockedClue?: DiscoveredClue;
}

export const INTERROGATION_SUSPECTS: InterrogationSuspect[] = [
  {
    id: 'kavita',
    name: 'Dr. Kavita Gokhale',
    age: 48,
    berth: 'Coupé E · Berth 17',
    role: 'Former VayuGen Toxicologist / Clinical Auditor',
    voiceProfile: 'kavita',
    coverImage: '/evidence/thumb/e09_uv_tray_ambient.webp',
    openingStatement:
      'Inspector, it is nearly two in the morning. I stayed inside Coupé E with my migraine tablet and headphones from Thane onwards. I barely recognized Vikramaditya Deshmukh in that rain.',
    statements: [
      {
        id: 'kavita-1',
        claim:
          '“I never left Coupé E once the train pulled out of Karjat, and I certainly carried nothing into Deshmukh’s compartment.”',
        pressReply:
          'You think every woman holding a thermos on Central Railway is a chemist? I gave up hospital audits seven years ago. Show me one piece of proof putting me at his window or anywhere near that reagent.',
        contradictionExhibits: ['E-07', 'E-09', 'E-12', 'E-27', 'E-28', 'INF-02'],
        crackReply:
          'Stop—wait! Turn off that lamp! Call my counsel now! Listen to me—the chai never had anything in it, anyone who says I touched his tea cup is lying! It was ONLY his chrome water bottle after he popped that beta-blocker at 21:15... My brother Siddharth burned to ash in Bhiwandi Annex while Deshmukh walked into a ₹1,400 crore IPO!',
        wrongExhibitReply:
          'That document has nothing to do with me, Officer. Don’t embarrass Special Crime Branch with guesswork.',
      },
    ],
    confessionSummary:
      'CRACKED: Dr. Kavita Gokhale slipped fatally—admitting the tea was clean and implicating herself over the laced stainless water carafe and Siddharth Gokhale’s 2004 Bhiwandi framing.',
    unlockedClue: {
      id: 'clue-int-kavita',
      exhibitId: 'INT-03',
      title: 'Interrogation Slip: Kavita Reveals Laced Water Carafe',
      detail:
        'Under confrontation, Dr. Kavita Gokhale shattered composure—blurting out that poison was placed exclusively in Deshmukh’s water carafe for his 21:15 pill to avenge Siddharth Gokhale (Bhiwandi 2004).',
    },
  },
  {
    id: 'devendra',
    name: 'Devendra Kulkarni',
    age: 56,
    berth: 'Cabin B · Berth 5',
    role: 'Retired Central Railway Mechanical Engineer',
    voiceProfile: 'devendra',
    coverImage: '/evidence/thumb/e08_door_lock_macro.webp',
    openingStatement:
      'I retired from Lonavala Traction Shed eight years ago, Inspector. I boarded Karjat for my morning ophthalmology appointment at Sassoon Hospital. I don’t even know how modern LHB locks operate.',
    statements: [
      {
        id: 'devendra-1',
        claim:
          '“Coupé F’s sliding door was bolted from inside by the passenger himself, and his watch stopped at 22:11. Nobody from the corridor could touch that latch.”',
        pressReply:
          'An engineer builds bridges and coaches to hold together—I have no quarrel with corporate pharma executives. Unless you have ironclad physical proof from that door cam or my satchel, let an old man sit.',
        contradictionExhibits: ['E-08', 'E-10', 'E-05B', 'INF-01', 'E-06', 'E-27'],
        crackReply:
          'Look at my hands, Inspector... forty years maintaining Central Railway rolling stock. Square T-Key #04 still sits right in my brass key ring! Asha died screaming behind a locked solvent door in Bhiwandi on 18 November 2004 while that bastard slept in Worli! When Kavita tapped at 21:45, I unlocked Coupé F from the corridor, crushed his watch crystal to 22:11, and threw the brass bolt back over from outside. Take my statement. I’m not running.',
        wrongExhibitReply:
          'You’re barking down the wrong track, Officer. Check the actual mechanical lock on Carriage H1 before accusing a railwayman.',
      },
    ],
    confessionSummary:
      'CONFESSED: Devendra Kulkarni admitted retaining CR Emergency Brass T-Key #04, entering Coupé F post-mortem to smash Deshmukh’s watch to 22:11, and re-bolting the sliding door from the corridor.',
    unlockedClue: {
      id: 'clue-int-devendra',
      exhibitId: 'INT-02',
      title: 'Signed Confession: Devendra Used Exterior T-Key #04',
      detail:
        'Retired engineer Devendra Kulkarni confessed to using his unreturned 2018 Brass T-Key #04 after death to re-bolt Coupé F from outside and smash the watch to 22:11 in vengeance for Asha Kulkarni (2004).',
    },
  },
  {
    id: 'suresh',
    name: 'Suresh Pawar',
    age: 38,
    berth: 'Staff Seat',
    role: 'IRCTC 1AC Coach Attendant (Carriage H1)',
    voiceProfile: 'suresh',
    coverImage: '/evidence/thumb/cctv_e23_pantry.webp',
    openingStatement:
      'Sahib, I swear on my children! I served hot tea before Karjat, pushed the dinner trolley into Cabin C at Monkey Hill halt, and stayed right by my attendant vestibule seat until Lonavala!',
    statements: [
      {
        id: 'suresh-1',
        claim:
          '“I never went back inside Coupé F after 21:15, never touched that man’s briefcase, and never dropped anything out of the carriage!”',
        pressReply:
          'Why would a ₹18,000-a-month attendant kill a VIP passenger?! Everyone on Cabin C saw me carrying their dinner thalis in the Pantry corridor at 21:42! Don’t pin a murder on me!',
        contradictionExhibits: ['E-13', 'E-10', 'E-18', 'E-23', 'E-19', 'E-25'],
        crackReply:
          'Sahib please—I DIDN’T KILL HIM! Hear me! A Panaji broker paid me ₹2.25 lakh over UPI just to lift the black leather binder once he fell asleep! I was pouring hot sambar in Pantry Car at 21:42! When I unlocked Coupé F with the spare pantry catch at 21:49—his body was ALREADY cold and blue on the berth! I panicked, grabbed only the briefcase, and tossed the waterproof pouch to the black Safari under Monkey Hill culvert at 21:58!',
        wrongExhibitReply:
          'No, Sahib! Ask Harish-bhai in Cabin C—I didn’t poison any chai! Why are you showing me that?',
      },
    ],
    confessionSummary:
      'CONFESSED TO BRIEFCASE THEFT ONLY: Suresh Pawar swore Dr. Deshmukh was ALREADY cold dead at 21:49 when he entered on Raichand’s Panaji payroll to steal the briefcase and toss it at Monkey Hill (21:58).',
    unlockedClue: {
      id: 'clue-int-suresh',
      exhibitId: 'INT-01',
      title: 'Pawar Statement: Victim Already Dead Cold @ 21:49',
      detail:
        'Suresh Pawar cracked under culvert & UPI pressure—confessing Crime #2 (stealing briefcase at 21:49 for ₹2.25L and tossing at 21:58) while swearing Deshmukh was ALREADY dead at 21:49.',
    },
  },
  {
    id: 'rohan',
    name: 'Rohan Sawant',
    age: 41,
    berth: 'Cabin A · Berth 1',
    role: 'VP Commercial, VayuGen Pharma',
    voiceProfile: 'rohan',
    coverImage: '/evidence/thumb/cctv_e21_csmt.webp',
    openingStatement:
      'Inspector Kulkarni, yes, Vikram and I had words at CSMT Concourse about company compliance. After Karjat I bolted Cabin A-1 and slept straight through until Lonavala.',
    statements: [
      {
        id: 'rohan-1',
        claim:
          '“I remained asleep in Cabin A Berth 1 from 21:00 right up to 22:25 when TTE Kadam banged on doors at Lonavala.”',
        pressReply:
          'Fine, it was a heated argument on Platform 14, not an assassination plot! Have your GRP check my Berth 1 pillow—I never went anywhere near Coupé F, and my lawyer knows every judge in Pune.',
        contradictionExhibits: ['E-04', 'E-05', 'E-21'],
        crackReply:
          'Alright, dammit—keep the press out of this! I paid TTE Kadam a thousand rupees at 21:10 so I could slip discreetly into Coupé G with Meera Nair from BioNova until 22:05! We didn’t want a corporate conflict-of-interest leak. That proves I wasn’t inside Coupé F when Deshmukh died!',
        wrongExhibitReply:
          'That doesn’t disprove Cabin A at all, Inspector. My corporate counsel will file for immediate release.',
      },
    ],
    confessionSummary:
      'ALIBI VERIFIED (RED HERRING CLEARED): Rohan Sawant admitted paying ₹1,000 for a discreet Coupé G berth swap with Meera Nair (21:10–22:05), eliminating him as Coupé F’s killer.',
  },
  {
    id: 'nikhil',
    name: 'Nikhil Deshpande',
    age: 33,
    berth: 'Cabin B · Berth 8',
    role: 'Pharma Regional Sales Representative',
    voiceProfile: 'nikhil',
    coverImage: '/evidence/thumb/phone_csmt_board.webp',
    openingStatement:
      'Sir, I’m just a medical sales rep heading home to Kothrud with my bag. I didn’t even know VayuGen’s Compliance chief was riding in H1 until GRP stopped us!',
    statements: [
      {
        id: 'nikhil-1',
        claim:
          '“Wait—you found ₹4 lakh cash in my cabin satchel? That’s just my family flat advance in Pune, nothing to do with any pharma murder!”',
        pressReply:
          'Wallah sir, check my HDFC withdrawal slip from Dadar branch and my builder agreement in Kothrud! Ask my seatmate Devendra-kaka—I didn’t step two feet past Cabin B!',
        contradictionExhibits: ['E-03', 'E-26'],
        crackReply:
          'Look, here’s my builder’s stamped receipt for Kothrud Flat 402—my brother-in-law insisted on cash registration earnest money. I never once stepped near Coupé F or Panvel Cold-Chain!',
        wrongExhibitReply:
          'Sir, I swear I don’t even know those people—please verify my bank slip instead!',
      },
    ],
    confessionSummary:
      'CLEARED (NOISE LEAD): ₹4L cash verified as legitimate personal flat down-payment earnest money in Pune; zero link to Crime #1 or Crime #2.',
  },
];
