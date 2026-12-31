// 24 Little Mahjong layouts. Every layout has an even tile count so pairs can clear.
(() => {
  function rect(x0, y0, w, h, z) {
    const out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push({ x: x0 + x, y: y0 + y, z });
    return out;
  }
  function even(slots) { return slots.length % 2 ? slots.slice(0, -1) : slots; }
  const LAYOUTS = [
    { id: 'turtle', name: 'Turtle', slots: even([...rect(0, 0, 6, 4, 0), ...rect(1, 1, 4, 2, 1), ...rect(2, 1, 2, 2, 2)]) },
    { id: 'tower', name: 'Tower', slots: even([...rect(0, 0, 4, 3, 0), ...rect(0, 0, 4, 3, 1), ...rect(0, 0, 4, 3, 2)]) },
    { id: 'pyramid', name: 'Pyramid', slots: even([...rect(0, 0, 6, 5, 0), ...rect(1, 1, 4, 3, 1), ...rect(2, 2, 2, 1, 2)]) },
    { id: 'bridge', name: 'Bridge', slots: even([...rect(0, 1, 2, 3, 0), ...rect(4, 1, 2, 3, 0), ...rect(2, 2, 2, 1, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'fort', name: 'Fort', slots: even([...rect(0, 0, 6, 1, 0), ...rect(0, 4, 6, 1, 0), ...rect(0, 1, 1, 3, 0), ...rect(5, 1, 1, 3, 0), ...rect(2, 2, 2, 2, 1)]) },
    { id: 'butterfly', name: 'Butterfly', slots: even([...rect(0, 0, 2, 4, 0), ...rect(4, 0, 2, 4, 0), ...rect(2, 1, 2, 2, 1)]) },
    { id: 'diamond', name: 'Diamond', slots: even([{x:2,y:0,z:0},{x:1,y:1,z:0},{x:2,y:1,z:0},{x:3,y:1,z:0},{x:0,y:2,z:0},{x:1,y:2,z:0},{x:2,y:2,z:0},{x:3,y:2,z:0},{x:4,y:2,z:0},{x:1,y:3,z:0},{x:2,y:3,z:0},{x:3,y:3,z:0},{x:2,y:4,z:0},{x:2,y:2,z:1}]) },
    { id: 'stairs', name: 'Stairs', slots: even([...rect(0, 3, 2, 2, 0), ...rect(2, 2, 2, 2, 0), ...rect(4, 1, 2, 2, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'cross', name: 'Cross', slots: even([...rect(2, 0, 2, 5, 0), ...rect(0, 2, 6, 1, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'ring', name: 'Ring', slots: even([...rect(0, 0, 6, 1, 0), ...rect(0, 3, 6, 1, 0), ...rect(0, 1, 1, 2, 0), ...rect(5, 1, 1, 2, 0)]) },
    { id: 'twins', name: 'Twin towers', slots: even([...rect(0, 0, 2, 3, 0), ...rect(0, 0, 2, 3, 1), ...rect(4, 0, 2, 3, 0), ...rect(4, 0, 2, 3, 1)]) },
    { id: 'path', name: 'Garden path', slots: even([...rect(0, 0, 6, 2, 0), ...rect(1, 2, 4, 2, 0), ...rect(2, 1, 2, 2, 1)]) },
    { id: 'blanket', name: 'Picnic blanket', slots: even([...rect(0, 0, 5, 4, 0), ...rect(1, 1, 3, 2, 1)]) },
    { id: 'basket', name: 'Basket', slots: even([...rect(1, 0, 4, 1, 0), ...rect(0, 1, 6, 3, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'cake', name: 'Cake', slots: even([...rect(0, 2, 6, 2, 0), ...rect(1, 1, 4, 1, 1), ...rect(2, 0, 2, 1, 2)]) },
    { id: 'rocket', name: 'Rocket', slots: even([...rect(2, 0, 2, 5, 0), ...rect(1, 3, 4, 2, 0), ...rect(2, 1, 2, 2, 1)]) },
    { id: 'house', name: 'House', slots: even([...rect(1, 2, 4, 3, 0), ...rect(0, 1, 6, 1, 0), ...rect(2, 0, 2, 1, 0), ...rect(2, 3, 2, 1, 1)]) },
    { id: 'tree', name: 'Tree', slots: even([...rect(2, 3, 2, 2, 0), ...rect(1, 1, 4, 2, 0), ...rect(2, 0, 2, 1, 0), ...rect(2, 1, 2, 1, 1)]) },
    { id: 'wave', name: 'Wave', slots: even([...rect(0, 2, 2, 2, 0), ...rect(2, 1, 2, 2, 0), ...rect(4, 0, 2, 2, 0), ...rect(2, 1, 2, 1, 1)]) },
    { id: 'spiral', name: 'Spiral', slots: even([...rect(0, 0, 5, 1, 0), ...rect(4, 1, 1, 3, 0), ...rect(1, 4, 4, 1, 0), ...rect(0, 2, 1, 2, 0), ...rect(1, 2, 2, 1, 1)]) },
    { id: 'castle', name: 'Castle', slots: even([...rect(0, 1, 6, 3, 0), ...rect(0, 0, 1, 1, 0), ...rect(5, 0, 1, 1, 0), ...rect(2, 2, 2, 2, 1)]) },
    { id: 'meadow', name: 'Meadow', slots: even([...rect(0, 1, 6, 3, 0), ...rect(1, 0, 4, 1, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'lantern', name: 'Lantern', slots: even([...rect(2, 0, 2, 1, 0), ...rect(1, 1, 4, 3, 0), ...rect(2, 4, 2, 1, 0), ...rect(2, 2, 2, 1, 1)]) },
    { id: 'grand', name: 'Grand turtle', slots: even([...rect(0, 0, 8, 5, 0), ...rect(1, 1, 6, 3, 1), ...rect(2, 2, 4, 1, 2)]) },
  ];
  window.MahjongLayouts = { LAYOUTS };
})();
