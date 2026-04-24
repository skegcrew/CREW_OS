import React, { useEffect, useState } from 'react';
import { fetchRootDriveFolder, fetchDriveFolder, fetchDriveSheet, DriveFile, appendToDriveSheet } from '../lib/api';
import { PreshowCheck, parsePreshowChecks } from '../lib/parsers';
import { Plus, X, Folder, FileSpreadsheet, ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { useAuth } from '../lib/auth';

interface NavNode {
  id: string;
  name: string;
}

const VENUES = [
  { id: 'weekenders', name: 'Big Weekenders', image: '/Big Weekenders.jpg', folderMatch: 'Big Weekenders' },
  { id: 'centrestage', name: 'Centre Stage', image: '/Centre Stage.png', folderMatch: 'Centre Stage' },
  { id: 'reds', name: 'Reds', image: '/Reds.png', folderMatch: 'Reds' },
  { id: 'skyline', name: 'Skyline', image: '/Skyline.png', folderMatch: 'Skyline' },
  { id: 'studio', name: 'Studio', image: '/Studio.png', folderMatch: 'Studio' },
  { id: 'venuechecks', name: 'Venue Checks', image: '/Venue Checks.png', folderMatch: 'Venue Checks' },
];

const STUDIO_SHOWS = [
  { 
    id: 'animals', 
    name: 'Animals', 
    image: '/Animals.png', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSejgl1W6zB0RSfXkXPQeuZsghhdTuRK1njYw52UbXTNRFTZmg/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSddStq3wK4mzSwvZGBXE4JuUe8nj6di1S_GBcj3RcmRxAS_tg/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdLKms2dECWaiZ0W-DbZzBB-0FJPyORxBxXz_60QZaUZvgfNQ/viewform?usp=publish-editor' }
    ]
  },
  { 
    id: 'electric_city', 
    name: 'Electric City', 
    image: '/Electric City.jpg', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLScdmTVzlzE9UbcTMzmwV30umJeMhA301Bb4r21aQeFuVN6wLg/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSefdrSzdrEa28LFzCSOAYSF_IPdASZ4r1dZLzdE-7leoW6qXg/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSddjhvZERiQMm2PX9b6eEt3nTveLXYxTQYfJBPkJ0X88HqHww/viewform?usp=header' }
    ]
  },
  { 
    id: 'masked_singer', 
    name: 'Masked Singer Live', 
    image: '/Masked Singer.png', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeMN0PRJji_pddiOL6YmMZm3dhXYAOJx52gWqqCbKAnggN2iA/viewform?usp=header' },
      { name: 'AV', url: 'https://docs.google.com/forms/d/e/1FAIpQLScxWDV5HGFYQ-1OybXwBJc80CNac-a39E21X2BOvQWKNdLFpQ/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSezEmrki7brgNoKz979iMy45jexUrw7JD4dw3SYIz-qJ53PUA/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeDYinuYmnAdyIcgzWiybIEumbo0aNxt07xQfm2v5M128Inxg/viewform?usp=publish-editor' },
      { name: 'Camera', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfTKmDefFqsBsxIdoZxJi-oPHFzXLJefTdFmvggFgBkA3IJpA/viewform?usp=publish-editor' }
    ]
  },
  { 
    id: 'studio_live', 
    name: 'Studio Live', 
    image: '/Studio Live.png', 
    roles: [
      { name: 'LX', url: 'https://forms.gle/T6Vrz73LsQyWpR3H8' },
      { name: 'Sound', url: 'https://sites.google.com/view/preshowchecks/technical-team-home' },
      { name: 'Stage', url: 'https://sites.google.com/view/preshowchecks/technical-team-home' },
      { name: 'Camera', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeWc4TOUcDx-Tt7RBohAJvntn437-7PRQ-Or1YFs48Yrw9fYg/viewform?usp=header' }
    ]
  },
  { 
    id: 'cirque', 
    name: 'Cirque Du Hilarious', 
    image: '/Cirque Du Hilarious.jpg', 
    roles: [
      { name: 'LX', url: 'https://forms.gle/ug28UDpDqLiXu8mJ6' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfSXrQhCtoFsC37EKz-IIzryYmZ1_edbWSmfD-3RZwgLWO2Yg/viewform?usp=sf_link' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSei15cHVM_VAJOIVx_UXLEoXayMfzqXRb2f_Mj_tGlrfIuZiA/viewform?usp=header' }
    ]
  },
  { 
    id: 'wrestling', 
    name: 'MPW Wrestling', 
    image: '/MPW Wrestling.jpg', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe_RjB7m2KwdVLeMHxHfy9iPOqQv54pfNWwSjRWXRM182mr6A/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://sites.google.com/view/preshowchecks/technical-team-home' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeUDB6FDj6jxxOsVFkbLtidAuX8Kzgyt0kgDxaI6bXbcG52UA/viewform?usp=publish-editor' },
      { name: 'Camera', url: 'https://docs.google.com/forms/d/e/1FAIpQLScBewkHOvNLXqDIiY_B47Hw2Iij-5bJK0tNi_7AErCwlcmjBg/viewform?usp=publish-editor' }
    ]
  },
  { 
    id: 'maker', 
    name: 'Mister Maker', 
    image: '/Mister Maker.jpg', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSecdMbsxRZSZHxTkO1jHPj5z94Mwa_9-h7YRqmYATfrj9cBcQ/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdt-jps5OQNSvFo4tsybbZWGD3XD8OaXkNIXCSpuHG7QGTYeg/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe7peUdmcM2FhmB8oZHL-ToVUAYEVOYK22-LXG1lnxJZpe9sQ/viewform?usp=publish-editor' },
      { name: 'Camera', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdhvNeG6R5t7JM5RKTR-y4FSvnL3FN-TW6cd_km3Ra3008yyw/viewform?usp=publish-editor' }
    ]
  },
  { 
    id: 'dinosaur', 
    name: 'The Dinosaur That Pooped', 
    image: '/The Dinosaur That Pooped.jpg', 
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSecdMbsxRZSZHxTkO1jHPj5z94Mwa_9-h7YRqmYATfrj9cBcQ/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeElwa1mKEX_4xeRGH8gYog-ofi_CxYlZFSuGNBkci-wm9tSQ/viewform?usp=sf_link' },
      { name: 'Stage', url: 'https://forms.gle/KGuArjzGFRATDf9QA' },
      { name: 'Camera', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe6eXCjD4Uy1N9MWnO2Lm_E_x8jnTYpUXPnq-E0seLiLgTuBg/viewform?usp=header' }
    ]
  }
];

const REDS_SHOWS = [
  {
    id: 'night_at_reds',
    name: 'Night At Reds',
    image: '/Night At Reds.jpeg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLScOeG7LkFHekfAFpebfFdnaFzDBQR_UGu1COJwVN7Gb4QGKRw/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeSh2Ov8XlF5B9mkINNSZgtpNwyImqSLiBAsXTncCqP8UVAkg/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe6tiBiYja1wedee6piOX08gIctN8hear8IaLTUgyigY3rSGQ/viewform?usp=publish-editor' }
    ]
  },
  {
    id: 'gameshows',
    name: 'Gameshows',
    image: '/Gameshow.jpeg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfyHbEtOwD68saOb25rdhsQHfkVTc0VPTqPFTnvABg4lW7WLg/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe0KMo900PsjE_Oqf3uoC0_QPrrTcg82J_slxRUyS8xNPEBxA/viewform?usp=header' },
      { name: 'Spin Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLScH74LbbrbIM_0cBqTcA3UxFTpK50JaNMbXnvFLXTK8nRQF7A/viewform?usp=publish-editor' },
      { name: 'Drop Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLScplI0XAhBcWLr_oAcEqP-DbYm2WGPaCsYvu-jXjtw-ExeYgQ/viewform?usp=publish-editor' },
      { name: 'Live Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdaZpVIVfxu5Rm7YOH-ln2bymJBMm44QePsvmH2rQdHHWYzgg/viewform?usp=publish-editor' },
      { name: 'Rodeo Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfWCo8e0HM1X2q3bb4BKblScOx5KgQm0JgQx7vVG5HZJ3zQpA/viewform?usp=header' }
    ]
  },
  {
    id: 'bingo',
    name: 'Butlins Party Bingo',
    image: '/Bingo.jpeg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSd1FSJ1jSfFQcYu9wJChTSFwAHRSqRe4FWcw6oED8nvgwDKfg/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe9Y4O3DrunlT7p7h3ozicG2pHnblpNgIovzKuiY23OHOSUJA/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdWOxPb0sMBIay3NfkNZyjW0t7sQChMrKMAz8hYBIQp3vzqiA/viewform?usp=publish-editor' },
      { name: 'Stage (2hr)', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfLRphPid2SXfqdyZvSlRG5lRtWDpxFWWpBbBfNrqJ0iMgc8A/viewform?usp=publish-editor' }
    ]
  },
  {
    id: 'silent_disco',
    name: 'Silent Disco',
    image: '/Silent Disco.jpeg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLScOeG7LkFHekfAFpebfFdnaFzDBQR_UGu1COJwVN7Gb4QGKRw/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeSh2Ov8XlF5B9mkINNSZgtpNwyImqSLiBAsXTncCqP8UVAkg/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSex8DVlMMKE9WjR_jFI4pr9uRy8LTLuRc1uOocfLFX4_VSKAQ/viewform?usp=publish-editor' }
    ]
  },
  {
    id: 'dance_academy',
    name: 'Dance Academy',
    image: '/Dance Academy.jpeg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeuacKGOKy2hUaK4ypEUo0t4WJY4_c5v4HGlkeZ1EeVmn-Biw/viewform?usp=sf_link' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeSh2Ov8XlF5B9mkINNSZgtpNwyImqSLiBAsXTncCqP8UVAkg/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSe7xNX9TnKZOY--sCF8zquFITiJ1jAQQRz3p2XLorfY-N3Fjg/viewform?usp=publish-editor' }
    ]
  }
];

const CENTRE_STAGE_SHOWS = [
  {
    id: 'iconic',
    name: 'Iconic',
    image: '/Iconic.png',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfgiA-RLp0iNSZkLu4BOc4JQjR9YoiKYGeMkuMhLBkpU1Tn6Q/viewform?usp=publish-editor' },
      { name: 'Laser', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfbFvIg-4UH13MkFsg0yCqhEp76xCGYbtraJSArWDNTSOMPWw/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfam5WR2R41ltG7YrmxYh8geticIEuzs-ug7kuF1waU0cEDRg/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLScBjbeAU45j6UIoD_nE6lEaZrRaY6aSm7TFTPm2nHsy1ReFAA/viewform?usp=header' }
    ]
  },
  {
    id: 'jack',
    name: 'Jack & The Beanstalk',
    image: '/Jack & The Beanstalk.jpg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdohVLbCXCeEdWrb4cHTBi32U8zwOQM6fGOpkRkAC7WHyB1xA/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeXB98lFrE3cqF-pE17vOrYk5E8DcpSx7FqhrosnV90hfWL1g/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://lh3.googleusercontent.com/sitesv/AA5AbUCJFNrjJ_bcZykvTBoVQtrB92AJaNSszwxYyxC5G1z3TsPVM8tGzzLzZcr8WaA_lM6-9KIatwme4mNN2F7ZT9_h-5OeE20eM_tDiC-zprcFUSiNTaRo491QezWg0VH4QyRLKVs4zY00c181WJleM4Vih9ZiWe21QSLoy6jeCejJK5ntEgv0WGSX8R04odL8_En4cqGDkjgwB15CRDQEQOTRANPtWfCpSVl8Kg0=w1280' }
    ]
  },
  {
    id: 'peppa',
    name: 'Peppa Pig',
    image: '/Peppa Pig.jpg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSce7UbiGrQd5JfwRXwR64p0dwlM6b2h9g6sqq93TDwGSf1vMg/viewform?usp=publish-editor' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSd-HeAONmBn-Xpsbk7jbbIp4GWxTdPXm7-IBkKiGxJ0ZAiKPQ/viewform?usp=header' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLScRp-zZAwrkSLkYwH898g_ynFQloLDCp2Z04zRLUEHQMuo86w/viewform?usp=publish-editor' }
    ]
  },
  {
    id: 'theatre_rock',
    name: 'Theatre Of Rock',
    image: '/Theatre Of Rock.jpg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSfFpy2RcOyjHhMPJFGAKr10z1HIl7M4IEmQE2Nq-m--y2nthQ/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLScio8iTg_AV6GPUWjLQcSPlUOEwm8HSwHCq9AhhLdyQfKMprQ/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLScXuf3XnC53E_VjFPG1K7Y-efTUBFi2rB_LtdvaKZencGIWgA/viewform?usp=publish-editor' }
    ]
  },
  {
    id: 'brainiac',
    name: 'Brainiac',
    image: '/Brainiac.jpg',
    roles: [
      { name: 'LX', url: 'https://docs.google.com/forms/d/e/1FAIpQLSc_t913IORoHJ7qTgXjcRGWjOlwtEgLTcQGr_KfR7Hn0z-PFA/viewform?usp=header' },
      { name: 'Sound', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeELH41hdOmYin5RZxg92Cy1xUbU3cXnwlK5Ikq4Yy7oLhaHw/viewform?usp=publish-editor' },
      { name: 'Stage', url: 'https://docs.google.com/forms/d/e/1FAIpQLSftyYa_90uBEY1ViiLzGuO4mJU-uER971WUZZC_y9_HYFTPwQ/viewform?usp=header' }
    ]
  }
];

const SKYLINE_SHOWS = [
  { 
    id: 'tiny_tots', 
    name: 'Tiny Tots', 
    image: '/Tiny Tots.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeUZMzrhJr4IagCnsAvNRS5mvUgb-49vz-CUgPpVe03jCPV6A/viewform?usp=header' }]
  },
  { 
    id: 'jump_start', 
    name: 'Jump Start', 
    image: '/Jump Start.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLScB3kuZt5kzSEkohm2F3SjpPltX4zTjsY_o2qmVbQNP24IzUQ/viewform?usp=publish-editor' }]
  },
  { 
    id: 'imagine_that', 
    name: 'Imagine That', 
    image: '/Imagine That.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeDMtlruL01x0lw9pkFTUPFx_M-ZrDpdCLrfnG8Ecy0LQvXRA/viewform?usp=publish-editor' }]
  },
  { 
    id: 'defenders', 
    name: 'Defenders', 
    image: '/Defenders.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLScx518LBkZA6nH4yR55U1-Nh_VuANAMyC8vHOqFfx-PaXCToA/viewform?usp=publish-editor' }]
  },
  { 
    id: 'dino_expo', 
    name: 'Dino Expo', 
    image: '/Dino Expo.png', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdMOPMo8VrBxV-Cz6ihBjnyXUfRZp8xTTSLD1tGwCNmP5T8NQ/viewform?usp=header' }]
  },
  { 
    id: 'beside_sea', 
    name: 'Beside The Sea', 
    image: '/Beside The Sea.png', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdTwu7dmXMVH6KU0imGrOANR6yTPPHvi4db-FaG-vl1vCXhEw/viewform?usp=header' }]
  },
  { 
    id: 'sarakasi', 
    name: 'Sarakasi', 
    image: '/Sarakasi.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLScEEj7-_QIvXWN7VvRCpF_PF5u_AtT4SYKdw6z2B52r0VSJOw/viewform?usp=header' }]
  },
  { 
    id: 'redcoat_live', 
    name: 'Redcoat Live', 
    image: '/Redcoat Live.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeQ2zIvUHsUY3591frfKVvPCUbdDi0au7TRjSZNh47X3wXuNg/viewform?usp=publish-editor' }]
  },
  { 
    id: 'puppet_castle', 
    name: 'Puppet Castle', 
    image: '/Puppet Castle.jpg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSeC0-sjKRlg56s5R2GKlkf2n339YR_5gboQK6QJ-WvkTkQCjg/viewform?usp=publish-editor' }]
  }
];

const VENUE_CHECKS_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScPuQPhGEcgWGxehpBIcK0FcU9X2ZCyUf66CKMDv1BZUqSoow/viewform?usp=publish-editor';

const BIG_WEEKENDERS_SHOWS = [
  { 
    id: 'weekender_silent_disco', 
    name: 'Silent Disco', 
    image: '/Big Weekender Silent Disco.jpeg', 
    roles: [{ name: 'Check', url: 'https://docs.google.com/forms/d/e/1FAIpQLSdAyBIbL19rdHeBoysiM-ly1EqHMu07-bbYU9TgXhQ1Tu8EzA/viewform?usp=sf_link' }]
  }
];

export default function PreshowTab() {
  const { user } = useAuth();
  const [rootFolderId, setRootFolderId] = useState<string | null>(null);
  const [selectedVenue, setSelectedVenue] = useState<typeof VENUES[0] | null>(null);
  const [selectedShow, setSelectedShow] = useState<any | null>(null);
  const [navStack, setNavStack] = useState<NavNode[]>([]);
  const [currentItems, setCurrentItems] = useState<DriveFile[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  
  const [selectedSheetId, setSelectedSheetId] = useState<string | null>(null);
  const [selectedSheetName, setSelectedSheetName] = useState<string | null>(null);
  const [checks, setChecks] = useState<PreshowCheck[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const initialFormState = {
    testMidi: 'Yes', checkHazeFluid: 'Yes', hazersDS: 'Yes', middleScreen: 'Yes',
    fullyWorkingRig: 'Yes', vesuviosWorking: 'Yes', sparksWorking: 'Yes',
    venueHoopsLit: 'Yes', completedBy: '', anyIssues: ''
  };
  const [formData, setFormData] = useState(initialFormState);

  // Initial Load - Find Root Preshow Folder
  useEffect(() => {
    async function loadRoot() {
      try {
        const rootFiles = await fetchRootDriveFolder();
        const preshowFolder = rootFiles.find(f => f.name.toLowerCase().includes('preshow'));
        
        if (!preshowFolder) {
           setError("Could not find a folder with 'Preshow' in the name in your root Drive folder.");
           return;
        }
        setRootFolderId(preshowFolder.id);
      } catch (err: any) {
        setError(err.message);
      }
    }
    loadRoot();
  }, []);

  // Fetch items whenever NavStack or SelectedVenue changes
  useEffect(() => {
    if (!selectedVenue || !rootFolderId || selectedSheetId) return;

    async function loadExplorer() {
      setLoadingItems(true);
      try {
        // If navStack is empty, we are looking for Years inside the Preshow folder
        const parentId = navStack.length === 0 ? rootFolderId : navStack[navStack.length - 1].id;
        const childFiles = await fetchDriveFolder(parentId);
        
        // Filter and sort logic
        let validFiles = childFiles.filter(f => 
           f.mimeType === 'application/vnd.google-apps.folder' || 
           f.mimeType === 'application/vnd.google-apps.spreadsheet' ||
           !f.mimeType
        );

        // If we are at the YEAR level (navStack is Preshow -> Year)
        // We might want to automatically jump into the Venue folder if it exists
        // But the user said "It will show 2 square buttons/icons for 2025/2026, then it will show respective square buttons for venues" in the previous turn.
        // NOW the user wants Venues FIRST.
        // So: Root -> Venue Buttons -> Years (folders) -> Sheets?
        // Let's check if the years are inside the venue folders or vice versa.
        // User said: "In my drive in the 'Preshow Checks' folder there is 2 folders 2025 and 2026. In those respective folders there is more folders for individual venues: Skyline, Reds, Centre Stage, Studio."
        // So the flow is: Root -> Select Venue (Dashboard) -> YEAR (2025/2026) -> That Venue folder in that Year -> Sheets.

        validFiles.sort((a, b) => {
           const aIsFolder = a.mimeType === 'application/vnd.google-apps.folder';
           const bIsFolder = b.mimeType === 'application/vnd.google-apps.folder';
           if (aIsFolder && !bIsFolder) return -1;
           if (!aIsFolder && bIsFolder) return 1;
           return a.name.localeCompare(b.name);
        });

        setCurrentItems(validFiles);
      } catch (err: any) {
        setError(err.message);
      }
      setLoadingItems(false);
    }
    loadExplorer();
  }, [navStack, selectedVenue, rootFolderId, selectedSheetId]);

  // Load Sheet Data
  useEffect(() => {
    if (!selectedSheetId) return;
    
    async function fetchSheetData() {
        setLoadingData(true);
        try {
            const rows = await fetchDriveSheet(selectedSheetId!);
            setChecks(parsePreshowChecks(rows));
        } catch (err: any) {
            setError(err.message);
        }
        setLoadingData(false);
    }
    fetchSheetData();
  }, [selectedSheetId]);

  const selectVenue = (venue: typeof VENUES[0]) => {
     setSelectedVenue(venue);
     setSelectedShow(null);
     // After selecting a venue, we are at the root of Preshow Checks looking for Years
     setNavStack([]); 
  };

  const navigateTo = async (file: DriveFile) => {
     if (selectedVenue?.id === 'studio' || selectedVenue?.id === 'reds' || selectedVenue?.id === 'centrestage' || selectedVenue?.id === 'skyline' || selectedVenue?.id === 'weekenders') return; // Handled by separate grid

     if (file.mimeType === 'application/vnd.google-apps.spreadsheet') {
        setSelectedSheetId(file.id);
        setSelectedSheetName(file.name);
     } else {
        // If we just clicked a YEAR folder (e.g. 2025), we should check if there is a subfolder matching the selected venue
        setLoadingItems(true);
        try {
           const venueMatch = selectedVenue?.folderMatch.toLowerCase();
           const subItems = await fetchDriveFolder(file.id);
           const venueFolder = subItems.find(f => 
             f.mimeType === 'application/vnd.google-apps.folder' && 
             f.name.toLowerCase().includes(venueMatch!)
           );

           if (venueFolder) {
              // Automatically jump into the Venue folder for this year
              setNavStack(prev => [...prev, { id: file.id, name: file.name }, { id: venueFolder.id, name: venueFolder.name }]);
           } else {
              // Just go into the folder as normal
              setNavStack(prev => [...prev, { id: file.id, name: file.name }]);
           }
        } catch (err: any) {
           setError("Failed to navigate: " + err.message);
        }
        setLoadingItems(false);
     }
  };

  const navigateBack = () => {
    if (selectedShow) {
       setSelectedShow(null);
    } else if (selectedSheetId) {
       setSelectedSheetId(null);
       setSelectedSheetName(null);
    } else if (navStack.length > 0) {
       setNavStack(prev => prev.slice(0, -1));
    } else if (selectedVenue) {
       setSelectedVenue(null);
    }
  };

  const jumpToNav = (index: number) => {
     setSelectedShow(null);
     if (selectedSheetId) {
        setSelectedSheetId(null);
        setSelectedSheetName(null);
     }
     setNavStack(prev => prev.slice(0, index + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSheetId) return;
    setSubmitting(true);
    const now = new Date();
    const timestamp = now.toLocaleString('en-GB');

    const newRow = [
      timestamp, formData.testMidi, formData.checkHazeFluid, formData.hazersDS, 
      formData.middleScreen, formData.fullyWorkingRig, formData.vesuviosWorking, 
      formData.sparksWorking, formData.venueHoopsLit, formData.completedBy, 
      formData.anyIssues
    ];

    try {
      await appendToDriveSheet(selectedSheetId, [newRow]);

      const rows = await fetchDriveSheet(selectedSheetId);
      setChecks(parsePreshowChecks(rows));
      setShowModal(false);
      setFormData(initialFormState);
    } catch (err: any) {
      alert("Failed to submit check: " + err.message);
    }
    setSubmitting(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col h-full overflow-hidden relative">
      
      {/* Dynamic Header & Breadcrumbs */}
      <div className="p-4 border-b border-zinc-800 flex items-center gap-3 shrink-0 bg-zinc-950">
         <button 
           onClick={navigateBack} 
           disabled={!selectedVenue}
           className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800 transition-colors"
         >
            <ChevronLeft size={20} className="text-zinc-300" />
         </button>
         
         <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mask-gradient-right pb-1">
            <button 
              onClick={() => { setSelectedVenue(null); setNavStack([]); setSelectedSheetId(null); }}
              className={`text-sm font-bold whitespace-nowrap transition-colors ${!selectedVenue ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              Preshow Checks
            </button>
            
            {selectedVenue && (
               <>
                 <ChevronRight size={14} className="text-zinc-600 shrink-0" />
                 <button 
                   onClick={() => { setNavStack([]); setSelectedSheetId(null); setSelectedShow(null); }}
                   className={`text-sm font-bold whitespace-nowrap transition-colors ${navStack.length === 0 && !selectedSheetId && !selectedShow ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                 >
                   {selectedVenue.name}
                 </button>
               </>
            )}

            {selectedShow && (
               <>
                 <ChevronRight size={14} className="text-zinc-600 shrink-0" />
                 <span className="text-sm font-bold whitespace-nowrap text-white">
                    {selectedShow.name}
                 </span>
               </>
            )}

            {navStack.map((node, i) => (
              <React.Fragment key={node.id}>
                <ChevronRight size={14} className="text-zinc-600 shrink-0" />
                <button 
                  onClick={() => jumpToNav(i)}
                  className={`text-sm font-bold whitespace-nowrap transition-colors ${i === navStack.length - 1 && !selectedSheetId ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                  {node.name}
                </button>
              </React.Fragment>
            ))}

            {selectedSheetId && (
               <>
                 <ChevronRight size={14} className="text-zinc-600 shrink-0" />
                 <span className="text-sm font-bold whitespace-nowrap text-amber-500">
                    {selectedSheetName}
                 </span>
               </>
            )}
         </div>

         {selectedSheetId && (
            <div className="ml-auto pl-4">
              <button 
                onClick={() => setShowModal(true)}
                className="bg-amber-500 text-black px-4 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors flex items-center gap-2"
              >
                Log Check <Plus size={16} />
              </button>
            </div>
         )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto bg-zinc-950/30">
        
        {error ? (
           <div className="p-8 text-center text-red-500 bg-red-500/10 m-4 rounded flex-1 flex justify-center items-center">{error}</div>
        ) : !selectedVenue ? (
           /* --- ROOT VENUE DASHBOARD --- */
           <div className="p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {VENUES.map(venue => (
                venue.id === 'venuechecks' ? (
                  <a
                    key={venue.id}
                    href={VENUE_CHECKS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800 transition-colors hover:border-zinc-700"
                  >
                    <img 
                      src={venue.image} 
                      alt={venue.name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://placehold.co/400x400/18181b/f59e0b?text=${encodeURIComponent(venue.name)}`;
                      }}
                    />
                  </a>
                ) : (
                  <button
                    key={venue.id}
                    onClick={() => selectVenue(venue)}
                    className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800 transition-colors hover:border-zinc-700"
                  >
                    <img 
                      src={venue.image} 
                      alt={venue.name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://placehold.co/400x400/18181b/f59e0b?text=${encodeURIComponent(venue.name)}`;
                      }}
                    />
                  </button>
                )
              ))}
           </div>
         ) : (selectedVenue.id === 'studio' || selectedVenue.id === 'reds' || selectedVenue.id === 'centrestage' || selectedVenue.id === 'skyline' || selectedVenue.id === 'weekenders') && !selectedShow ? (
           /* --- CUSTOM SHOW SELECTION (STUDIO, REDS, CENTRE STAGE, SKYLINE, or WEEKENDERS) --- */
           <div className="p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
              {(selectedVenue.id === 'studio' ? STUDIO_SHOWS : 
                selectedVenue.id === 'reds' ? REDS_SHOWS : 
                selectedVenue.id === 'centrestage' ? CENTRE_STAGE_SHOWS : 
                selectedVenue.id === 'skyline' ? SKYLINE_SHOWS :
                BIG_WEEKENDERS_SHOWS).map(show => (
                <button
                   key={show.id}
                   onClick={() => setSelectedShow(show)}
                   className="group relative aspect-square overflow-hidden rounded-xl bg-zinc-900 border border-zinc-800 transition-colors hover:border-zinc-700"
                >
                   <img 
                      src={show.image} 
                      alt={show.name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://placehold.co/400x400/18181b/f59e0b?text=${encodeURIComponent(show.name)}`;
                      }}
                   />

                </button>
              ))}
           </div>
        ) : (selectedVenue.id === 'studio' || selectedVenue.id === 'reds' || selectedVenue.id === 'centrestage' || selectedVenue.id === 'skyline' || selectedVenue.id === 'weekenders') && selectedShow ? (
           /* --- SHOW ROLE SELECTION --- */
           <div className="p-8 flex flex-col items-center justify-center min-h-[400px]">
              <div className="mb-8 text-center px-4">
                 <h3 className="text-2xl font-bold text-white mb-2">{selectedShow.name}</h3>
                 <p className="text-zinc-500">Select your role to open the corresponding check form</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full max-w-5xl px-6">
                 {selectedShow.roles.map((role: any) => (
                   <a
                      key={role.name}
                      href={role.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col items-center justify-center aspect-square bg-zinc-900 border border-zinc-800 rounded-3xl p-6 transition-all hover:bg-amber-500 hover:border-amber-400 hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(245,158,11,0.2)]"
                   >
                      <div className="w-16 h-16 rounded-2xl bg-zinc-800 group-hover:bg-amber-400/30 flex items-center justify-center mb-4 transition-colors">
                         <span className="text-xl font-black text-amber-500 group-hover:text-amber-950 uppercase">{role.name}</span>
                      </div>
                      <span className="text-lg font-bold text-zinc-300 group-hover:text-zinc-950 tracking-tight text-center">{role.name} Checks</span>
                      <span className="text-[10px] mt-2 font-bold uppercase tracking-widest text-zinc-600 group-hover:text-zinc-800">Launch Form</span>
                   </a>
                 ))}
              </div>
           </div>
        ) : selectedSheetId ? (
           /* --- SPREADSHEET TABLE VIEW --- */
           loadingData ? (
             <div className="p-8 text-center text-zinc-500 flex-1 flex justify-center items-center h-full">Loading checklist data...</div>
           ) : (
             <table className="w-full text-sm text-left">
              <thead className="bg-zinc-800/50 text-zinc-400 sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="p-4 font-medium min-w-[100px]">Date</th>
                  <th className="p-4 font-medium text-center">Rig Working</th>
                  <th className="p-4 font-medium text-center">Hazers</th>
                  <th className="p-4 font-medium text-center">Sparks</th>
                  <th className="p-4 font-medium text-center">Hoops</th>
                  <th className="p-4 font-medium min-w-[200px]">Issues</th>
                  <th className="p-4 font-medium text-right">Tech</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {checks.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-zinc-500">No logs found. Start by adding a check!</td></tr>
                )}
                {checks.slice().reverse().map((check, i) => (
                  <tr key={i} className="hover:bg-zinc-800/50 transition-colors">
                    <td className="p-4 text-zinc-300 font-medium whitespace-nowrap">{check.timestamp.split(' ')[0]}</td>
                    <td className="p-4 text-center">
                      {check.fullyWorkingRig.toLowerCase() === 'yes' ? <span className="text-green-500">✓</span> : <span className="text-red-500 font-bold">✗</span>}
                    </td>
                    <td className="p-4 text-center">
                       {check.hazersDS.toLowerCase() === 'yes' ? <span className="text-green-500">✓</span> : <span className="text-red-500 font-bold">✗</span>}
                    </td>
                    <td className="p-4 text-center">
                      {check.sparksWorking.toLowerCase() === 'yes' ? <span className="text-green-500">✓</span> : <span className="text-red-500 font-bold">✗</span>}
                    </td>
                    <td className="p-4 text-center">
                      {check.venueHoopsLit.toLowerCase() === 'yes' ? <span className="text-green-500">✓</span> : <span className="text-red-500 font-bold">✗</span>}
                    </td>
                    <td className="p-4 max-w-sm">
                       {check.anyIssues ? (
                         <span className="text-amber-500 text-xs truncate block" title={check.anyIssues}>{check.anyIssues}</span>
                       ) : (
                         <span className="text-zinc-600 text-xs">None</span>
                       )}
                    </td>
                    <td className="p-4 text-right text-zinc-400">{check.completedBy}</td>
                  </tr>
                ))}
              </tbody>
             </table>
           )
        ) : (
           /* --- FOLDER EXPLORER VIEW --- */
           loadingItems ? (
             <div className="p-8 text-center text-zinc-500 flex-1 flex justify-center items-center h-full">Fetching folder contents...</div>
           ) : currentItems.length === 0 ? (
             <div className="p-8 text-center text-zinc-500 flex-1 flex justify-center items-center h-full">This folder is empty.</div>
           ) : (
             <div className="p-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {currentItems.map(file => {
                   const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                   return (
                     <button
                       key={file.id}
                       onClick={() => navigateTo(file)}
                       className="aspect-square bg-zinc-900 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/80 rounded-2xl flex flex-col items-center justify-center p-4 transition-all hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-amber-500 group"
                     >
                       {isFolder ? (
                         <Folder size={48} className="text-amber-500/80 mb-3 group-hover:scale-110 transition-transform" />
                       ) : (
                         <FileSpreadsheet size={48} className="text-emerald-500/80 mb-3 group-hover:scale-110 transition-transform" />
                       )}
                       <span className="text-sm font-medium text-zinc-300 text-center line-clamp-2">{file.name}</span>
                     </button>
                   );
                })}
             </div>
           )
        )}
      </div>

      {/* New Pre-show Check Modal */}
      {showModal && (
        <div className="absolute inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm rounded-2xl">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-950 shrink-0">
              <h3 className="text-xl font-bold">Log Pre-show Check</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-500 hover:text-white transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="overflow-y-auto p-6 flex-1 bg-zinc-900/50">
              <form id="preshowForm" onSubmit={handleSubmit} className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Left Column: Checks list */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-widest pb-2 border-b border-zinc-800">System Checks</h4>
                    
                    {[
                      { key: 'testMidi', label: 'Test MIDI Sync' },
                      { key: 'checkHazeFluid', label: 'Check Haze Fluid Levels' },
                      { key: 'hazersDS', label: 'Hazers Down-Stage Working' },
                      { key: 'middleScreen', label: 'Middle Screen Lowered/Tested' },
                      { key: 'fullyWorkingRig', label: 'Fully Working Rig' },
                      { key: 'vesuviosWorking', label: 'Vesuvios Active' },
                      { key: 'sparksWorking', label: 'Sparks / Pyro Checked' },
                      { key: 'venueHoopsLit', label: 'Venue Hoops Lit' },
                    ].map(check => (
                      <div key={check.key} className="flex items-center justify-between p-3 bg-zinc-900 border border-zinc-800 rounded-lg">
                        <span className="text-sm font-medium text-zinc-300">{check.label}</span>
                        <select 
                          name={check.key} 
                          value={(formData as any)[check.key]} 
                          onChange={handleInputChange} 
                          className="bg-zinc-950 border border-zinc-700 rounded-md px-2 py-1 text-sm text-white focus:outline-none focus:border-amber-500 w-24"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                          <option value="N/A">N/A</option>
                        </select>
                      </div>
                    ))}
                  </div>

                  {/* Right Column: Information & submit issues */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-zinc-500 uppercase tracking-widest pb-2 border-b border-zinc-800">Final Sign-off</h4>
                    
                    <div className="space-y-1 pt-2">
                       <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Completed By *</label>
                       <input required name="completedBy" value={formData.completedBy} onChange={handleInputChange} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:border-amber-500" placeholder="e.g. John Doe" />
                    </div>

                    <div className="space-y-1">
                       <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Any Issues/Notes</label>
                       <textarea name="anyIssues" value={formData.anyIssues} onChange={handleInputChange} rows={6} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-3 text-sm text-white focus:outline-none focus:border-amber-500 resize-none" placeholder="Report blown lamps, weird midi cues, or DMX drops..." />
                    </div>
                  </div>
                </div>

              </form>
            </div>
            
            <div className="p-6 border-t border-zinc-800 flex justify-end gap-3 bg-zinc-950 shrink-0">
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg font-bold text-sm text-white hover:bg-zinc-800 transition-colors"
                disabled={submitting}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                form="preshowForm"
                disabled={submitting}
                className="bg-amber-500 text-black px-6 py-2 rounded-lg font-bold text-sm hover:bg-amber-400 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Log'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
