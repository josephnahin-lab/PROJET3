(() => {
  const scriptUrl = document.currentScript?.src || window.location.href;
  const productImage = file => new URL(file, new URL('.', scriptUrl)).href;
  window.YnnovixSeedProducts = [
    {
      id: 'demo-udelox-plus',
      name: 'Udelox Plus',
      category: 'Suspension buvable',
      description: 'Suspension de 250 ml. Le visuel indique de l’hydroxyde d’aluminium, de l’hydroxyde de magnésium et de la siméticone.',
      image: productImage('images/produits/udelox-plus.jpg')
    },
    {
      id: 'demo-cicatrex',
      name: 'Cicatrex',
      category: 'Poudre cutanée',
      description: 'Poudre cutanée de 20 g. Le visuel indique du sulfate de néomycine et de la bacitracine.',
      image: productImage('images/produits/cicatrex.jpg')
    },
    {
      id: 'demo-udocal-d',
      name: 'Udocal-D',
      category: 'Comprimés effervescents',
      description: 'Boîte de 20 comprimés effervescents. Le visuel indique calcium 500 mg et vitamine D3 500 UI.',
      image: productImage('images/produits/udocal-d.jpg')
    },
    {
      id: 'demo-udestine',
      name: 'Udestine',
      category: 'Sirop',
      description: 'Sirop de 60 ml. Le visuel indique de la desloratadine à 0,5 mg/ml.',
      image: productImage('images/produits/udestine.jpg')
    },
    {
      id: 'demo-udofer',
      name: 'Udofer',
      category: 'Sirop',
      description: 'Sirop de 200 ml sans sucre. Le visuel indique de la polymaltose de fer, équivalant à 100 mg de fer élémentaire par 10 ml.',
      image: productImage('images/produits/udofer.jpg')
    }
  ];
})();
