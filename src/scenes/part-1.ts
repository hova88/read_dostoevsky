import type { ScenePart } from './types'

export default {
  scenes: [
    [59, '彼得堡街头', 'St. Petersburg streets', [0]],
    [77, '阿辽娜家门口', 'Alyona’s doorway', [0, 8]],
    [91, '阿辽娜的客厅', 'Alyona’s sitting room', [0, 8]],
    [123, '阿辽娜的客厅', 'Alyona’s sitting room', [0]],
    [127, '阿辽娜的客厅', 'Alyona’s sitting room', [0, 8]],
    [147, '街头', 'The street', [0]],
    [151, '地下酒店', 'Basement tavern', [0]],
    [169, '地下酒店', 'Basement tavern', [0, 4]],

    [173, '地下酒店', 'Basement tavern', [0, 4]],
    [259, '去柯节尔家的路上', 'On the way to Kozel’s', [0, 4]],
    [263, '柯节尔家的楼梯', 'Stairs at Kozel’s', [0, 4]],
    [267, '玛尔美拉朵夫家', 'The Marmeladovs’ room', [0, 4, 5, 7]],
    [279, '玛尔美拉朵夫家门口', 'The Marmeladovs’ doorway', [0, 4, 5, 7, 17]],
    [281, '归途', 'On the way home', [0]],

    [293, '罗佳的阁楼', 'Rodya’s garret', [0]],
    [295, '罗佳的阁楼', 'Rodya’s garret', [0, 15]],
    [367, '罗佳的阁楼', 'Rodya’s garret', [0]],
    [371, '阁楼里读家信', 'Reading the letter at home', [0]],
    [379, '走出阁楼', 'Leaving the garret', [0]],

    [383, '沃米大街', 'Vassilyevsky Prospect', [0]],
    [409, '克林荫路', 'K. Boulevard', [0]],
    [481, '林荫路的长椅', 'Bench on the boulevard', [0]],

    [495, '林荫路的长椅', 'Bench on the boulevard', [0]],
    [509, '去群岛的路上', 'On the way to the islands', [0]],
    [513, '彼得罗夫斯基岛', 'Petrovsky Island', [0]],
    [515, '梦中的故乡', 'Childhood town in a dream', [0]],
    [607, '彼得罗夫斯基岛', 'Petrovsky Island', [0]],
    [621, '涅瓦河上的桥', 'Bridge over the Neva', [0]],
    [629, '干草市场', 'Hay Market', [0, 9]],
    [647, '干草市场归途', 'Leaving the Hay Market', [0]],

    [655, '回想干草市场', 'Recalling the Hay Market', [0]],
    [657, '初访阿辽娜家（回忆）', 'First visit to Alyona’s (memory)', [0, 8]],
    [659, '小饭铺（回忆）', 'Eating house (memory)', [0]],
    [701, '罗佳的阁楼', 'Rodya’s garret', [0]],
    [703, '罗佳的阁楼 · 上午', 'Rodya’s garret · Morning', [0, 15]],
    [719, '罗佳的阁楼 · 下午', 'Rodya’s garret · Afternoon', [0, 15]],
    [731, '罗佳的阁楼', 'Rodya’s garret', [0]],
    [743, '阁楼下的楼梯', 'Stairs below the garret', [0]],
    [753, '房东的厨房门口', 'Landlady’s kitchen door', [0, 15]],
    [755, '大门的门道', 'Gateway', [0]],
    [761, '彼得堡街头', 'St. Petersburg streets', [0]],
    [773, '阿辽娜住处的院子', 'Alyona’s courtyard', [0]],
    [775, '二楼楼梯口', 'Second-floor landing', [0, 22, 23]],
    [779, '四楼楼梯口', 'Fourth-floor landing', [0]],
    [783, '阿辽娜家门口', 'Alyona’s doorway', [0, 8]],

    [789, '阿辽娜家门口', 'Alyona’s doorway', [0, 8]],
    [793, '阿辽娜的客厅', 'Alyona’s sitting room', [0, 8]],
    [831, '阿辽娜的卧室', 'Alyona’s bedroom', [0]],
    [837, '阿辽娜的客厅', 'Alyona’s sitting room', [0, 9]],
    [841, '阿辽娜家', 'Alyona’s flat', [0]],
    [845, '阿辽娜家的前室', 'Alyona’s entryway', [0]],
    [943, '楼梯间', 'Stairwell', [0]],
    [947, '二楼楼梯口', 'Second-floor landing', [0, 22, 23]],
    [953, '楼梯间', 'Stairwell', [0]],
    [955, '二楼空房', 'Empty flat on the second floor', [0]],
    [957, '街头', 'The street', [0]],
    [965, '通往人工河的小巷', 'Lane to the canal', [0]],
    [971, '罗佳住处的院子', 'Rodya’s courtyard', [0]],
    [973, '回到阁楼', 'Back in the garret', [0]],
  ],
  voices: {
    '0': '73 79 83 101 105 109 113 117 121 131 137 141 145 149 153 ' +
      '181 187 199 203 289 301 307 317 321 325 329 333 339 343 349 353 357 361 365 ' +
      '385-387 403 415 419 429 433 439 449 455 471 475 481 485 ' +
      '503 507 545 603 609 613 617-619 623 715 727 759 793 797 801 809 815 819 845',
    t0: '67 77 85 93-97 125 281-285 383 391 395 399 405 487 495 499 511 ' +
      '741 747 751 755 761 767-771 777-779 833 851 855 861 865 875 933 941 953 963',
    l1: '371-377',
    '4': '179 183-185 189 197 201 205 209 215-217 221 225 229 233 237 245 257 261 275',
    '5': '269 273 277',
    '8': '81 89 99 103 107 111 115 119 129 133 139 143 795 807 813 817 821 825',
    '9': '633 639 645',
    '15': '297 303 309 313 319 323 327 331 337 341 345 351 355 359 705 709 713 717 723-725',
    // The painter pursuing Mitka is distinct from the driver in the childhood dream.
    '22': '947 951',
    x: '71 159-161 165-167 195 211 235 241 249-253 417 421 425 437 441-447 451 459 463-467 479 ' +
      '517 521-543 547-557 563-565 569-577 581-597 601 605 631 635-637 641-643 ' +
      '661 665 669-675 679-697 739 867 873 877-917 921-929 935 939 967',
  },
} satisfies ScenePart
