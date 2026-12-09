import kaplay from "kaplay";

const k = kaplay({
    width: 180,
    height: 320,
    scale: 2,
});

k.loadRoot("./"); // A good idea for Itch.io publishing later
k.loadSprite("background", "background/background.png" )
k.loadSprite("catHead", "sprites/catHead.png");
k.loadSprite("catBody", "sprites/catBody.png");
k.loadSprite("catBum", "sprites/catBum.png");

const background = add([
    sprite("background"),
    pos(0, 0)
])

const playButton = add([
    k.rect(40, 20),
])

const cat = add([
    sprite("catHead"),
    pos(36, 90),
    "shape",
]);

const catBody1 = cat.add([
    sprite("catBody"),
    pos(32, 0),
    "shape",
])

const catBody2 = cat.add([
    sprite("catBum"),
    pos(64, 0),
    "shape",
])


