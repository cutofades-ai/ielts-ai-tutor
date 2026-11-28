export const SPEAKING_BANK = {
  "Part 1": [
    { topic: "Work & Studies", text: "Do you work or are you a student? What do you find most interesting about what you do?" },
    { topic: "Hometown", text: "Tell me about your hometown. What makes it a good or bad place to live?" },
    { topic: "Accommodation", text: "Do you live in a house or an apartment? Which room do you spend the most time in, and why?" },
    { topic: "Family", text: "How much time do you spend with your family, and what do you usually do together?" },
    { topic: "Hobbies & Daily Routine", text: "What is your favourite part of your daily routine, and has it changed over the years?" },
    { topic: "Food & Cooking", text: "Do you prefer home-cooked meals or eating out at restaurants? Why?" },
    { topic: "Music", text: "What kind of music do you usually listen to, and when do you listen to it most?" },
    { topic: "Sports & Fitness", text: "Do you prefer watching sports or taking part in them? Why?" },
    { topic: "Travelling & Holidays", text: "How do you usually spend your holidays—relaxing in one place or exploring somewhere new?" },
    { topic: "Technology", text: "Which piece of technology do you rely on most in your everyday life?" },
    { topic: "Weather", text: "What kind of weather do you enjoy most, and how does it affect your mood?" },
    { topic: "Shopping", text: "Do you prefer shopping online or in physical stores? Why?" },
  ],
  "Part 2": [
    {
      topic: "Decision Making",
      text: "Describe a time when you had to make a difficult decision.\nYou should say:\n• what the decision was\n• when you made it\n• how long it took you to make the decision\nand explain why it was so difficult to make.",
    },
    {
      topic: "Technology",
      text: "Describe a piece of technology you find difficult to use.\nYou should say:\n• what it is\n• when you got it or started using it\n• what makes it difficult to use\nand explain how you feel about using it.",
    },
    {
      topic: "Travel & Memory",
      text: "Describe a memorable journey you made in the past.\nYou should say:\n• where you went\n• who you went with\n• what happened during the journey\nand explain why it was so memorable.",
    },
    {
      topic: "Places & Cities",
      text: "Describe a crowded place you have visited.\nYou should say:\n• where it was and when you went there\n• why you went there\n• what the place looked like\nand explain how you felt about being in that crowded place.",
    },
  ],
  "Part 3": [
    { topic: "Society & Decisions", text: "Do you think young people today find it harder to make major life decisions than previous generations did?" },
    { topic: "Tech & Generations", text: "Why do some people struggle to adapt to new technologies as they get older, and how can society support them?" },
    { topic: "Tourism & Cities", text: "How has the growth of mass tourism affected historic cities, and do the economic benefits outweigh the drawbacks?" },
    { topic: "Future of Work & Cities", text: "In the future, do you think cities will become even more overcrowded, or will remote work reverse urbanisation?" },
  ],
};

export const WRITING_BANK = {
  "Task 1": [
    {
      topic: "Line Graph · Digital Habits",
      prompt: "The line graph below shows the percentage of the population using daily mobile banking across three age groups in a European country between 2012 and 2024.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" width="640" height="340" style="background:#0f172a;font-family:sans-serif">
        <text x="320" y="26" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="bold">Daily Mobile Banking Usage by Age Group (2012–2024)</text>
        <g stroke="#334155" stroke-width="1">
          <line x1="70" y1="60" x2="590" y2="60"/><line x1="70" y1="110" x2="590" y2="110"/>
          <line x1="70" y1="160" x2="590" y2="160"/><line x1="70" y1="210" x2="590" y2="210"/>
          <line x1="70" y1="260" x2="590" y2="260"/>
        </g>
        <g fill="#94a3b8" font-size="11" text-anchor="end">
          <text x="60" y="64">100%</text><text x="60" y="114">75%</text><text x="60" y="164">50%</text>
          <text x="60" y="214">25%</text><text x="60" y="264">0%</text>
        </g>
        <g fill="#94a3b8" font-size="11" text-anchor="middle">
          <text x="90" y="282">2012</text><text x="210" y="282">2015</text><text x="330" y="282">2018</text>
          <text x="450" y="282">2021</text><text x="570" y="282">2024</text>
        </g>
        <polyline fill="none" stroke="#6366f1" stroke-width="3" points="90,216 210,170 330,116 450,84 570,72"/>
        <polyline fill="none" stroke="#10b981" stroke-width="3" points="90,236 210,204 330,160 450,120 570,98"/>
        <polyline fill="none" stroke="#f59e0b" stroke-width="3" points="90,252 210,244 330,224 450,182 570,148"/>
        <g fill="#e2e8f0" font-size="10">
          <text x="82" y="208">22%</text><text x="202" y="162">45%</text><text x="322" y="108">72%</text><text x="442" y="76">88%</text><text x="562" y="64">94%</text>
          <text x="82" y="232">12%</text><text x="202" y="198">28%</text><text x="322" y="152">50%</text><text x="442" y="112">70%</text><text x="562" y="92">81%</text>
          <text x="95" y="254">4%</text><text x="205" y="238">8%</text><text x="322" y="218">18%</text><text x="442" y="176">39%</text><text x="562" y="142">56%</text>
        </g>
        <g font-size="11" fill="#e2e8f0">
          <rect x="140" y="305" width="14" height="4" fill="#6366f1"/><text x="160" y="311">Ages 18–34</text>
          <rect x="270" y="305" width="14" height="4" fill="#10b981"/><text x="290" y="311">Ages 35–54</text>
          <rect x="400" y="305" width="14" height="4" fill="#f59e0b"/><text x="420" y="311">Ages 55+</text>
        </g>
      </svg>`,
    },
    {
      topic: "Bar Chart · Energy Mix",
      prompt: "The bar chart compares the proportion of electricity generated from renewable sources versus fossil fuels across four countries in 2023.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" width="640" height="340" style="background:#0f172a;font-family:sans-serif">
        <text x="320" y="26" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="bold">Electricity Generation Share by Source (2023)</text>
        <g stroke="#334155" stroke-width="1">
          <line x1="70" y1="60" x2="590" y2="60"/><line x1="70" y1="110" x2="590" y2="110"/>
          <line x1="70" y1="160" x2="590" y2="160"/><line x1="70" y1="210" x2="590" y2="210"/>
          <line x1="70" y1="260" x2="590" y2="260"/>
        </g>
        <g fill="#94a3b8" font-size="11" text-anchor="end">
          <text x="60" y="64">100%</text><text x="60" y="114">75%</text><text x="60" y="164">50%</text>
          <text x="60" y="214">25%</text><text x="60" y="264">0%</text>
        </g>
        <rect x="105" y="64" width="32" height="196" fill="#10b981"/><text x="121" y="58" text-anchor="middle" fill="#e2e8f0" font-size="10">98%</text>
        <rect x="142" y="256" width="32" height="4" fill="#f43f5e"/><text x="158" y="250" text-anchor="middle" fill="#e2e8f0" font-size="10">2%</text>
        <text x="140" y="282" text-anchor="middle" fill="#cbd5e1" font-size="12">Norway</text>
        <rect x="235" y="156" width="32" height="104" fill="#10b981"/><text x="251" y="150" text-anchor="middle" fill="#e2e8f0" font-size="10">52%</text>
        <rect x="272" y="164" width="32" height="96" fill="#f43f5e"/><text x="288" y="158" text-anchor="middle" fill="#e2e8f0" font-size="10">48%</text>
        <text x="270" y="282" text-anchor="middle" fill="#cbd5e1" font-size="12">Germany</text>
        <rect x="365" y="212" width="32" height="48" fill="#10b981"/><text x="381" y="206" text-anchor="middle" fill="#e2e8f0" font-size="10">24%</text>
        <rect x="402" y="108" width="32" height="152" fill="#f43f5e"/><text x="418" y="102" text-anchor="middle" fill="#e2e8f0" font-size="10">76%</text>
        <text x="400" y="282" text-anchor="middle" fill="#cbd5e1" font-size="12">Japan</text>
        <rect x="495" y="190" width="32" height="70" fill="#10b981"/><text x="511" y="184" text-anchor="middle" fill="#e2e8f0" font-size="10">35%</text>
        <rect x="532" y="130" width="32" height="130" fill="#f43f5e"/><text x="548" y="124" text-anchor="middle" fill="#e2e8f0" font-size="10">65%</text>
        <text x="530" y="282" text-anchor="middle" fill="#cbd5e1" font-size="12">Australia</text>
        <g font-size="11" fill="#e2e8f0">
          <rect x="190" y="302" width="12" height="12" fill="#10b981"/><text x="208" y="312">Renewables</text>
          <rect x="360" y="302" width="12" height="12" fill="#f43f5e"/><text x="378" y="312">Fossil Fuels</text>
        </g>
      </svg>`,
    },
  ],
  "Task 2": [
    {
      topic: "Opinion (Agree / Disagree)",
      prompt: "In many countries, people are choosing to live alone or in smaller family units rather than in extended households.\n\nDo you think the advantages of this trend outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.",
    },
    {
      topic: "Discussion (Both Views)",
      prompt: "Some people believe that governments should invest heavily in public transport to reduce traffic congestion, while others argue that building wider roads and encouraging electric cars is a better solution.\n\nDiscuss both views and give your own opinion. Write at least 250 words.",
    },
    {
      topic: "Problem & Solution",
      prompt: "Today, many university graduates find it difficult to secure jobs related to their field of study.\n\nWhat are the main causes of this problem, and what measures can universities and governments take to address it? Write at least 250 words.",
    },
  ],
};

export const READING_BANK = [
  {
    id: "vertical-farming",
    label: "1 · Vertical Farming (TFNG + Gaps)",
    title: "The Rise of Vertical Urban Farming",
    paragraphs: [
      "As global urbanisation accelerates, feeding expanding metropolitan populations without clearing additional forestland has become one of the century’s most pressing agricultural challenges. Traditional open-field farming relies heavily on predictable rainfall, vast expanses of arable soil, and long-distance refrigerated supply chains. In response to these vulnerabilities, agricultural engineers have increasingly turned to vertical farming—the practice of cultivating crops in vertically stacked layers inside controlled indoor environments.",
      "Unlike conventional greenhouses, modern vertical farms completely exclude natural sunlight and soil. Instead, plants grow in hydroponic or aeroponic systems, where roots are either submerged in nutrient-rich water or periodically misted with a mineral solution. Customised LED arrays emit specific wavelengths of red and blue light, tailored precisely to stimulate photosynthesis while minimising wasted thermal energy. Because these facilities are sealed, farmers can regulate temperature, humidity, and carbon dioxide levels year-round, eliminating seasonal disruptions and removing the need for chemical pesticides.",
      "Perhaps the most compelling environmental argument in favour of vertical farming is water conservation. Hydroponic recirculation captures evaporated moisture and unused runoff, allowing indoor farms to use up to 95 percent less water per kilogram of produce than conventional irrigation. Furthermore, locating farms inside repurposed warehouses or shipping containers near city centres drastically shortens food miles. Leafy greens harvested in the morning can reach local supermarkets within hours, preserving nutritional value and reducing spoilage during transit.",
      "Despite these advantages, critics caution that vertical farming is far from a universal replacement for traditional agriculture. Its primary bottleneck is electricity consumption. Operating continuous artificial lighting and climate-control units demands substantial power, making indoor operations economically viable only where energy costs are low or renewable grids are well established. Moreover, calorie-dense staple crops such as wheat, rice, and maize require far too much energy and space to grow profitably indoors. Consequently, most agricultural economists agree that vertical farms will complement rather than replace conventional rural farming, excelling primarily in high-margin herbs, berries, and salad greens."
    ],
    questions: [
      { id: "r1_q1", type: "tfng", prompt: "1. Vertical farming was developed partly to avoid clearing more natural forests for crops.", answer: "TRUE", options: ["TRUE", "FALSE", "NOT GIVEN"] },
      { id: "r1_q2", type: "tfng", prompt: "2. Modern vertical farms use a combination of natural sunlight and LED lamps to save electricity.", answer: "FALSE", options: ["TRUE", "FALSE", "NOT GIVEN"] },
      { id: "r1_q3", type: "tfng", prompt: "3. Sealed indoor farming environments mean chemical pesticides are no longer required.", answer: "TRUE", options: ["TRUE", "FALSE", "NOT GIVEN"] },
      { id: "r1_q4", type: "tfng", prompt: "4. Consumers are generally willing to pay higher prices for vertically farmed leafy greens.", answer: "NOT GIVEN", options: ["TRUE", "FALSE", "NOT GIVEN"] },
      { id: "r1_q5", type: "gap", limitWords: 1, prompt: "5. (ONE WORD ONLY) In aeroponic systems, plant roots are sprayed with a ______ solution.", answer: ["mineral"] },
      { id: "r1_q6", type: "gap", limitWords: 1, prompt: "6. (ONE WORD ONLY) Hydroponic recirculation cuts water usage by up to 95% compared with standard ______.", answer: ["irrigation"] },
      { id: "r1_q7", type: "gap", limitWords: 1, prompt: "7. (ONE WORD ONLY) The biggest economic barrier for vertical farms is high ______ consumption.", answer: ["electricity", "power"] },
      { id: "r1_q8", type: "gap", limitWords: 1, prompt: "8. (ONE WORD ONLY) Staple crops like wheat and ______ cannot yet be grown profitably indoors.", answer: ["maize", "rice"] },
    ],
  },
  {
    id: "chronobiology",
    label: "2 · Chronobiology (Headings + MCQ + YNNG)",
    title: "Chronobiology and the Architecture of Sleep",
    paragraphs: [
      "For much of industrial history, society treated sleep as a uniform biological pause—an inconvenience to be trimmed whenever deadlines loomed. Yet over the past three decades, chronobiologists have demonstrated that sleep is neither passive nor identical from person to person. Rather, human alertness and rest are governed by two interacting mechanisms: a homeostatic sleep drive that accumulates during waking hours, and a roughly 24-hour circadian pacemaker located in the brain’s suprachiasmatic nucleus (SCN).",
      "Crucially, the timing of this internal clock varies substantially across populations, a trait known as a person’s chronotype. While early risers—often dubbed 'larks'—reach peak cognitive performance before noon, 'owls' experience their sharpest focus late in the afternoon or evening. Genetic studies indicate that nearly half of this variation is inherited, meaning that forcing a biological night owl to function at 6 a.m. is not a test of willpower, but a clash with neurochemistry.",
      "This mismatch has given rise to what researchers term 'social jetlag': the chronic discrepancy between a person’s biological rhythm and the rigid schedules imposed by schools and offices. Several longitudinal studies suggest that adolescents are hit hardest by early school start times, because puberty naturally shifts melatonin secretion by nearly two hours. In districts that delayed high school bells by just 50 minutes, researchers documented measurable gains in attendance, mood, and academic test scores, alongside a decline in morning traffic accidents.",
      "Nevertheless, workplace reformers warn against swinging to the opposite extreme of total schedule chaos. Circadian alignment relies heavily on consistent environmental cues—known as zeitgebers—the strongest of which is morning daylight. When individuals keep wildly erratic bedtimes across weekdays and weekends, their internal clocks struggle to synchronise metabolic and immune functions. Thus, chronobiologists advocate flexible start windows paired with steady daily light exposure rather than abandoning structured routines altogether."
    ],
    questions: [
      {
        id: "r2_h1", type: "select",
        prompt: "1. Matching Headings — Choose the best heading for Paragraph A:",
        answer: "ii",
        options: [
          "i. Why flexible schedules still need consistent light cues",
          "ii. Challenging the old view of sleep with internal biological clocks",
          "iii. The measurable impact of later school bells on teenagers",
          "iv. How genetics dictates peak productivity hours",
          "v. Pharmaceutical treatments for chronic insomnia"
        ],
      },
      {
        id: "r2_h2", type: "select",
        prompt: "2. Matching Headings — Choose the best heading for Paragraph B:",
        answer: "iv",
        options: [
          "i. Why flexible schedules still need consistent light cues",
          "ii. Challenging the old view of sleep with internal biological clocks",
          "iii. The measurable impact of later school bells on teenagers",
          "iv. How genetics dictates peak productivity hours",
          "v. Pharmaceutical treatments for chronic insomnia"
        ],
      },
      {
        id: "r2_h3", type: "select",
        prompt: "3. Matching Headings — Choose the best heading for Paragraph C:",
        answer: "iii",
        options: [
          "i. Why flexible schedules still need consistent light cues",
          "ii. Challenging the old view of sleep with internal biological clocks",
          "iii. The measurable impact of later school bells on teenagers",
          "iv. How genetics dictates peak productivity hours",
          "v. Pharmaceutical treatments for chronic insomnia"
        ],
      },
      {
        id: "r2_h4", type: "select",
        prompt: "4. Matching Headings — Choose the best heading for Paragraph D:",
        answer: "i",
        options: [
          "i. Why flexible schedules still need consistent light cues",
          "ii. Challenging the old view of sleep with internal biological clocks",
          "iii. The measurable impact of later school bells on teenagers",
          "iv. How genetics dictates peak productivity hours",
          "v. Pharmaceutical treatments for chronic insomnia"
        ],
      },
      { id: "r2_q5", type: "tfng", prompt: "5. Most European universities have already adopted flexible exam schedules for night owls.", answer: "NOT GIVEN", options: ["YES", "NO", "NOT GIVEN"] },
      { id: "r2_q6", type: "tfng", prompt: "6. Delaying school start times in some districts led to fewer morning road accidents.", answer: "YES", options: ["YES", "NO", "NOT GIVEN"] },
      {
        id: "r2_q7", type: "mcq",
        prompt: "7. Why are teenagers especially vulnerable to 'social jetlag'?",
        answer: "B",
        options: ["A. They spend more hours using screens than adults.", "B. Puberty naturally delays their release of melatonin.", "C. Their SCN stops responding to morning light."],
      },
      {
        id: "r2_q8", type: "mcq",
        prompt: "8. What do chronobiologists recommend in Paragraph D?",
        answer: "C",
        options: ["A. Eliminating fixed daily routines completely.", "B. Sleeping much longer on weekends to catch up.", "C. Combining flexible start times with regular light exposure."],
      },
    ],
  },
  {
    id: "angkor-water",
    label: "3 · Angkor Archaeology (Matching + Word Bank)",
    title: "The Hydraulic Metropolis of Angkor",
    wordBank: "Word Bank (A–F):  A. drought   |   B. radar   |   C. population   |   D. silt   |   E. deforestation   |   F. reservoirs",
    paragraphs: [
      "For generations, archaeologists pictured Angkor—the medieval capital of the Khmer Empire in present-day Cambodia—as a ceremonial temple complex surrounded by sparse jungle villages. That view was overturned in the early 2000s when airborne laser scanning, known as LiDAR, pierced the dense forest canopy. Developed in collaboration with teams led by Damian Evans, these surveys revealed a sprawling low-density urban grid covering over 1,000 square kilometres, making Angkor the largest pre-industrial settlement on Earth.",
      "Central to sustaining such a vast population was an intricate hydraulic network of canals, moats, and colossal rectangular reservoirs called barays. According to hydrologist Matti Kummu, this water infrastructure performed a dual role: storing monsoon rainwater to irrigate rice fields during the dry season, while simultaneously channelling dangerous floodwaters away from monumental stone temples. Without this engineered landscape, annual agricultural yields could never have supported an estimated 750,000 inhabitants.",
      "Yet the very complexity that enabled Angkor’s expansion may have sown the seeds of its decline in the fourteenth and fifteenth centuries. Sediment core analyses conducted by paleoclimatologist Brendan Buckley point to severe decadal megadroughts alternating with violent monsoon deluges. When extreme floods overwhelmed weakened embankments, thick layers of sand and silt choked the primary distribution canals, crippling the empire’s capacity to feed its urban core.",
      "Historian Victor Lieberman cautions, however, against blaming climate alone. Military raids from neighbouring kingdoms, shifting maritime trade routes along the coast, and rising maintenance costs for temple estates compounded the ecological stress. Rather than a sudden, mysterious abandonment, Angkor appears to have undergone a gradual political and economic realignment towards southern river ports."
    ],
    questions: [
      {
        id: "r3_m1", type: "select",
        prompt: "1. Matching Researchers — Who linked Angkor's water crisis to alternating megadroughts and floods?",
        answer: "C",
        options: ["A. Damian Evans", "B. Matti Kummu", "C. Brendan Buckley", "D. Victor Lieberman"],
      },
      {
        id: "r3_m2", type: "select",
        prompt: "2. Matching Researchers — Who argued that warfare and shifting trade routes also drove Angkor's decline?",
        answer: "D",
        options: ["A. Damian Evans", "B. Matti Kummu", "C. Brendan Buckley", "D. Victor Lieberman"],
      },
      {
        id: "r3_m3", type: "select",
        prompt: "3. Matching Researchers — Who used aerial laser scanning to map Angkor's true urban footprint?",
        answer: "A",
        options: ["A. Damian Evans", "B. Matti Kummu", "C. Brendan Buckley", "D. Victor Lieberman"],
      },
      {
        id: "r3_m4", type: "select",
        prompt: "4. Matching Researchers — Who explained how barays balanced irrigation and flood protection?",
        answer: "B",
        options: ["A. Damian Evans", "B. Matti Kummu", "C. Brendan Buckley", "D. Victor Lieberman"],
      },
      {
        id: "r3_s1", type: "select",
        prompt: "5. Summary Completion (Word Bank) — Huge rectangular ______ stored monsoon water for dry-season farming.",
        answer: "F",
        options: ["A. drought", "B. radar", "C. population", "D. silt", "E. deforestation", "F. reservoirs"],
      },
      {
        id: "r3_s2", type: "select",
        prompt: "6. Summary Completion (Word Bank) — This system supported a pre-industrial ______ of roughly 750,000 people.",
        answer: "C",
        options: ["A. drought", "B. radar", "C. population", "D. silt", "E. deforestation", "F. reservoirs"],
      },
      {
        id: "r3_s3", type: "select",
        prompt: "7. Summary Completion (Word Bank) — Extreme floods eventually clogged the main canals with sand and ______.",
        answer: "D",
        options: ["A. drought", "B. radar", "C. population", "D. silt", "E. deforestation", "F. reservoirs"],
      },
      { id: "r3_g8", type: "tfng", prompt: "8. Angkor's population vanished overnight solely because of a single catastrophic earthquake.", answer: "FALSE", options: ["TRUE", "FALSE", "NOT GIVEN"] },
    ],
  },
];

export const LISTENING_BANK = [
  {
    id: "ls_p1_form",
    partLabel: "Part 1 · Form Completion",
    title: "Westgate Sports Centre Membership",
    instruction: "Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer. (Обращай внимание на диктовку букв и самоисправления!)",
    singleVoice: "Callirrhoe",
    script: [
      { speaker: "Speaker1", style: "Friendly British receptionist at a sports centre, clear natural pace", text: "Good morning, Westgate Sports Centre. How can I help you today?" },
      { speaker: "Speaker2", style: "Polite British postgraduate student, casual conversational tone", text: "Hi! I just started my postgraduate course here and I'd like to sign up for a gym and swimming membership." },
      { speaker: "Speaker1", style: "Friendly British receptionist", text: "Welcome to Westgate! Let me take a few details. Could I have your full name, please?" },
      { speaker: "Speaker2", style: "Polite British student", text: "Sure, it's Daniel Mercer. <short pause> That's M-E-R-C-E-R." },
      { speaker: "Speaker1", style: "Friendly British receptionist", text: "Thanks, Daniel. And what's your postcode? Is it W-G-4 7-P-L?" },
      { speaker: "Speaker2", style: "Polite British student, correcting gently", text: "Oh, I moved last week—my new flat is actually in W-G-6 9-B-T." },
      { speaker: "Speaker1", style: "Friendly British receptionist", text: "Got it, W-G-6 9-B-T. Now, last term our Off-Peak plan was 28 pounds a month, though from October it went up slightly to 32 pounds." },
      { speaker: "Speaker2", style: "Polite British student", text: "32 pounds is fine. When is the pool closed?" },
      { speaker: "Speaker1", style: "Friendly British receptionist", text: "It closes for maintenance every Wednesday morning until 9:30. Also, your induction session is compulsory. We had a slot tomorrow, oh wait—Marcus is covering a spin class then. Let's book you for Thursday at 2:30 instead. Please bring a padlock for the lockers." },
    ],
    questions: [
      { id: "l1_q1", type: "gap", limitWords: 1, prompt: "1. Surname: Daniel ______", answer: ["mercer"] },
      { id: "l1_q2", type: "gap", limitWords: 2, prompt: "2. Current postcode: ______", answer: ["wg6 9bt", "wg69bt"] },
      { id: "l1_q3", type: "gap", limitWords: 1, prompt: "3. Current monthly fee: £______", answer: ["32", "£32"] },
      { id: "l1_q4", type: "gap", limitWords: 1, prompt: "4. Pool closed for maintenance: ______ morning", answer: ["wednesday"] },
      { id: "l1_q5", type: "gap", limitWords: 1, prompt: "5. Induction session day: ______", answer: ["thursday"] },
      { id: "l1_q6", type: "gap", limitWords: 1, prompt: "6. Item needed for lockers: a ______", answer: ["padlock"] },
    ],
  },
  {
    id: "ls_p2_map",
    partLabel: "Part 2 · Map Labelling + MCQ",
    title: "Orientation Map of Riverview Science Museum",
    instruction: "Listen to the guide and label the map (A–E) + answer the multiple choice question.",
    singleVoice: "Charon",
    singleStyle: "Warm British museum guide, clear BBC announcer rhythm with natural pauses",
    mapSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 280" width="600" height="280" style="background:#0f172a;font-family:sans-serif">
      <text x="300" y="24" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="bold">Riverview Science Museum — Ground Floor Plan</text>
      <rect x="40" y="42" width="520" height="210" rx="8" fill="#020617" stroke="#334155" stroke-width="2"/>
      <!-- Entrance Bottom -->
      <rect x="245" y="238" width="110" height="20" fill="#6366f1"/><text x="300" y="252" text-anchor="middle" fill="#fff" font-size="11" font-weight="bold">MAIN ENTRANCE</text>
      <!-- Central Rotunda -->
      <circle cx="300" cy="148" r="36" fill="#1e293b" stroke="#475569"/><text x="300" y="152" text-anchor="middle" fill="#cbd5e1" font-size="11">Central Hall</text>
      <!-- Rooms A-E -->
      <rect x="60" y="60" width="110" height="55" rx="6" fill="#1e293b" stroke="#6366f1"/><text x="115" y="92" text-anchor="middle" fill="#a5b4fc" font-size="16" font-weight="bold">A</text>
      <rect x="245" y="55" width="110" height="45" rx="6" fill="#1e293b" stroke="#6366f1"/><text x="300" y="83" text-anchor="middle" fill="#a5b4fc" font-size="16" font-weight="bold">B</text>
      <rect x="430" y="60" width="110" height="55" rx="6" fill="#1e293b" stroke="#6366f1"/><text x="485" y="92" text-anchor="middle" fill="#a5b4fc" font-size="16" font-weight="bold">C</text>
      <rect x="60" y="165" width="110" height="55" rx="6" fill="#1e293b" stroke="#6366f1"/><text x="115" y="197" text-anchor="middle" fill="#a5b4fc" font-size="16" font-weight="bold">D</text>
      <rect x="430" y="165" width="110" height="55" rx="6" fill="#1e293b" stroke="#6366f1"/><text x="485" y="197" text-anchor="middle" fill="#a5b4fc" font-size="16" font-weight="bold">E</text>
    </svg>`,
    script: [
      { speaker: "Guide", text: "Welcome everyone to Riverview Science Museum. Let me quickly show you around the ground floor before you head off. Right now we're standing just inside the Main Entrance at the bottom of your map, facing the Central Hall." },
      { speaker: "Guide", text: "If you need to leave heavy coats or backpacks, walk straight ahead to the Central Hall, then turn immediately to your right—the Cloakroom is in that bottom-right corner room, right opposite the entrance side." },
      { speaker: "Guide", text: "Looking to the opposite bottom-left corner, right next to the entrance on your left, we've recently relocated our Café there so visitors can grab coffee before touring." },
      { speaker: "Guide", text: "Now, for our main exhibitions: walk past the Central Hall all the way to the far back wall, directly behind the hall—that top-centre gallery is the Space Pavilion. On the top-left corner, overlooking the river, you'll find the Robotics Lab, which used to be the gift shop until last spring." },
      { speaker: "Guide", text: "Finally, in the top-right corner room is our 3D Planetarium. Note that planetarium tickets are free, though you need to reserve a timed slot at the desk because seats fill up fast after lunch." },
    ],
    questions: [
      { id: "l2_m1", type: "select", prompt: "1. Cloakroom:", answer: "E", options: ["A", "B", "C", "D", "E"] },
      { id: "l2_m2", type: "select", prompt: "2. Museum Café:", answer: "D", options: ["A", "B", "C", "D", "E"] },
      { id: "l2_m3", type: "select", prompt: "3. Space Pavilion:", answer: "B", options: ["A", "B", "C", "D", "E"] },
      { id: "l2_m4", type: "select", prompt: "4. Robotics Lab:", answer: "A", options: ["A", "B", "C", "D", "E"] },
      { id: "l2_m5", type: "select", prompt: "5. 3D Planetarium:", answer: "C", options: ["A", "B", "C", "D", "E"] },
      {
        id: "l2_q6", type: "mcq",
        prompt: "6. What does the guide say about the 3D Planetarium?",
        answer: "B",
        options: [
          "A. Visitors must pay a small extra fee at the door.",
          "B. Entry is free, but booking a specific time slot is necessary.",
          "C. It is closed during the afternoon for school groups.",
        ],
      },
    ],
  },
  {
    id: "ls_p3_match",
    partLabel: "Part 3 · Matching + MCQ",
    title: "Coastal Microplastics Research (Mia & Liam)",
    instruction: "Match each research aspect with the students' decision (A–C) and answer the multiple-choice questions.",
    script: [
      { speaker: "Speaker1", style: "Female British university student, thoughtful tone", text: "Liam, before we hand in our microplastics proposal to Dr Evans, let's double-check our plan. We originally wrote down ten beaches along the north coast." },
      { speaker: "Speaker2", style: "Male British university student, practical tone", text: "Yeah, well, after checking the ferry timetable yesterday, visiting ten sites would blow half our grant on travel. Let's cut it down to four sites near the estuary—definitely four, no more." },
      { speaker: "Speaker1", style: "Female British student", text: "Agreed. What about wearing fleece jackets during fieldwork? Last year's team contaminated their samples with synthetic fibres, so I'm definitely switching to 100% cotton lab coats." },
      { speaker: "Speaker2", style: "Male British student", text: "Smart move. Now, what about the automated particle-counting software? It saves hours, though Dr Evans warned it sometimes confuses clear plastic with sand grains." },
      { speaker: "Speaker1", style: "Female British student", text: "True, so I'm not sure yet whether we'll rely on the software or stain everything with Nile Red dye under UV light first. Let's test both on Monday before deciding." },
      { speaker: "Speaker2", style: "Male British student", text: "Okay. And as for publishing a full public dashboard online right after lab work—honestly, we simply won't have time before June deadlines, so let's drop the dashboard idea completely." },
    ],
    questions: [
      {
        id: "l3_m1", type: "select",
        prompt: "1. Sampling at ten north coast beaches:",
        answer: "C",
        options: ["A. Definitely include / do", "B. Undecided — will test first", "C. Definitely drop / will not do"],
      },
      {
        id: "l3_m2", type: "select",
        prompt: "2. Wearing 100% cotton lab coats:",
        answer: "A",
        options: ["A. Definitely include / do", "B. Undecided — will test first", "C. Definitely drop / will not do"],
      },
      {
        id: "l3_m3", type: "select",
        prompt: "3. Using automated counting software:",
        answer: "B",
        options: ["A. Definitely include / do", "B. Undecided — will test first", "C. Definitely drop / will not do"],
      },
      {
        id: "l3_m4", type: "select",
        prompt: "4. Building a public online dashboard:",
        answer: "C",
        options: ["A. Definitely include / do", "B. Undecided — will test first", "C. Definitely drop / will not do"],
      },
      {
        id: "l3_q5", type: "mcq",
        prompt: "5. Why did Mia and Liam reduce the number of beaches?",
        answer: "B",
        options: ["A. Six beaches had restricted access.", "B. Transport costs and ferry schedules were impractical.", "C. Dr Evans wanted a smaller dataset."],
      },
    ],
  },
  {
    id: "ls_p4_lecture",
    partLabel: "Part 4 · Academic Lecture",
    title: "The Urban Heat Island Effect & Cool Cities",
    instruction: "Complete the lecture notes below. Write ONE WORD OR A NUMBER for each answer.",
    singleVoice: "Algieba",
    singleStyle: "Authoritative British university professor giving a clear academic lecture",
    script: [
      { speaker: "Lecturer", text: "Today we are examining a well-documented microclimatic phenomenon: the Urban Heat Island effect, where metropolitan centres record temperatures up to four degrees Celsius higher than surrounding rural landscapes." },
      { speaker: "Lecturer", text: "The primary driver is surface material. Dark asphalt roads and concrete facades possess low albedo—meaning they absorb solar radiation throughout the afternoon and release that stored heat slowly after sunset." },
      { speaker: "Lecturer", text: "In addition, dense high-rise blocks create what urban climatologists call 'street canyons', which trap outgoing infrared radiation and obstruct natural wind ventilation." },
      { speaker: "Lecturer", text: "Fortunately, cities are testing practical countermeasures. In Athens and Los Angeles, municipal crews apply reflective titanium-based coatings to rooftops and pavements, lowering surface temperatures by as much as twelve degrees." },
      { speaker: "Lecturer", text: "Another effective strategy is urban forestry. Beyond casting direct shade, trees cool the air through transpiration, a biological process where water vapour evaporates from leaves. However, planners warn that planting isolated trees in tiny concrete pits rarely works; trees require connected soil trenches to survive prolonged summer droughts." },
    ],
    questions: [
      { id: "l4_q1", type: "gap", limitWords: 1, prompt: "1. Dark asphalt and concrete absorb heat because they have low ______.", answer: ["albedo"] },
      { id: "l4_q2", type: "gap", limitWords: 1, prompt: "2. High-rise buildings form street '______' that block cooling winds.", answer: ["canyons"] },
      { id: "l4_q3", type: "gap", limitWords: 1, prompt: "3. Reflective roof coatings lower surface temperatures by up to ______ degrees.", answer: ["12", "twelve"] },
      { id: "l4_q4", type: "gap", limitWords: 1, prompt: "4. Trees cool air biologically via ______.", answer: ["transpiration"] },
      { id: "l4_q5", type: "gap", limitWords: 1, prompt: "5. City trees survive summer droughts better in connected ______ trenches.", answer: ["soil"] },
    ],
  },
];