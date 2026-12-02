(function (root) {
  const material = (name, slide, color) => Object.freeze({ name, slide, color });
  root.NinjaMaterials = Object.freeze({
    dry: material('Dry stone', 68, '#d2a885'),
    rough: material('Rough stone', 37, '#e4be98'),
    roots: material('Tree roots', 45, '#bfa270'),
    soil: material('Loose soil', 135, '#af8c70'),
    crystal: material('Smooth crystal', 186, '#a8c9e4'),
    moss: material('Moss', 96, '#88b993'),
    damp: material('Damp stone', 315, '#609eb3'),
    wet: material('Wet stone', null, '#6fc9ed'),
    resin: material('Sticky resin', 14, '#d5b769')
  });
})(typeof module === 'object' ? module.exports : globalThis);
