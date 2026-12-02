"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seed = void 0;
const core_1 = require("../core");
const shelves = [
    [
        "Protein",
        "Whey isolate|Vanilla bean|Cocoa nib|Cold brew",
        "Pea protein|Oat vanilla|Dark cacao|Plain",
        "Casein blend|Maple|Chocolate|Vanilla",
        "900 g",
    ],
    [
        "Vitamins",
        "Vitamin C|Chewable orange|Plain tablet|Berry chew",
        "B12|Mint lozenge|Berry lozenge|Plain tablet",
        "Daily multi|Citrus chew|Plain capsule|Berry chew",
        "60 count",
    ],
    [
        "Creatine",
        "Monohydrate|Unflavored|Lemon|Watermelon",
        "Micronized creatine|Unflavored|Lime|Peach",
        "Creatine sticks|Citrus|Berry|Plain",
        "30 servings",
    ],
    [
        "Pre-workout",
        "Training mix|Sour cherry|Grape|Lime",
        "Caffeine-free mix|Blood orange|Raspberry|Lemon",
        "Espresso mix|Mocha|Vanilla|Latte",
        "20 servings",
    ],
    [
        "Wellness",
        "Greens powder|Apple|Citrus|Mint",
        "Fiber blend|Plain|Pear|Orange",
        "Herbal tea|Ginger|Mint|Hibiscus",
        "30 servings",
    ],
    [
        "Food & drinks",
        "Oat bars|Cinnamon|Cocoa|Peanut",
        "Trail bites|Apricot|Cherry|Coconut",
        "Recovery shake|Vanilla|Chocolate|Strawberry",
        "6 pack",
    ],
    [
        "Hydration",
        "Electrolyte sticks|Pink grapefruit|Lime|Berry",
        "Hydration tabs|Lemon|Peach|Orange",
        "Sports drink|Mango|Citrus|Watermelon",
        "12 pack",
    ],
];
async function seed() {
    await (0, core_1.col)("attempts").createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
    await (0, core_1.col)("users").createIndex({ email: 1 }, { unique: true });
    await (0, core_1.col)("orders").createIndex({ owner: 1, key: 1 }, { unique: true });
    await (0, core_1.col)("sessions").createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
    if (await (0, core_1.col)("settings").findOne({ _id: "seeded" }))
        return;
    const put = (c, d) => (0, core_1.col)(c).updateOne({ _id: d._id }, { $setOnInsert: d }, { upsert: true });
    for (const [i, name] of [
        "North Market",
        "River District",
        "Depot East",
    ].entries())
        await put("locations", { _id: "loc" + i, name });
    for (const [i, row] of shelves.entries()) {
        let category = row[0];
        await put("categories", { _id: category, name: category });
        for (let j = 1; j <= 3; j++) {
            let [family, ...flavors] = row[j].split("|");
            for (let k = 0; k < 3; k++) {
                let sku = "SP-" + (1000 + i * 100 + j * 10 + k), price = 850 + i * 90 + j * 340 + k * 75;
                await put("products", {
                    _id: sku,
                    category,
                    family,
                    name: family + " · " + flavors[k],
                    variant: flavors[k],
                    size: row[4],
                    price,
                    active: true,
                    image: "/images/" + sku + ".png",
                    description: family +
                        " in " +
                        flavors[k].toLowerCase() +
                        ". " +
                        [
                            "A resealable pantry staple for a regular routine.",
                            "Portioned for travel and easy measuring.",
                            "An alternative for changing up your weekly rotation.",
                        ][j - 1],
                    deal: j === 1,
                });
                for (let l = 0; l < 3; l++)
                    await put("stock", {
                        _id: "loc" + l + "/" + sku,
                        location: "loc" + l,
                        sku,
                        qty: i + j + k + l === 1 ? 1 : (3 * i + 2 * j + k + 5 * l) % 22,
                    });
            }
        }
    }
    for (const [code, type, value] of [
        ["FIELD10", "percent", 10],
        ["TRAIL5", "fixed", 500],
        ["PAIR", "pair", 50],
    ])
        await put("promos", {
            _id: code,
            type,
            value,
            min: 0,
            active: true,
            start: "2020-01-01",
            end: "2099-12-31",
        });
    await put("settings", { _id: "membership", discount: 8, duration: 365 });
    await put("settings", { _id: "seeded" });
}
exports.seed = seed;
