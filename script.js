// Inicializa mapa
const map = L.map('map').setView([-19.92, -43.94], 11);

// Camada do mapa
L.tileLayer(
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    attribution: '&copy; OpenStreetMap'
  }
).addTo(map);

let marcadores = [];

// Função principal
async function buscarCEP() {

  const cep = document
    .getElementById('cep')
    .value
    .replace(/\D/g, '');

  if (cep.length !== 8) {
    alert("CEP inválido");
    return;
  }

  // Busca CEP
  const respostaCEP = await fetch(
    `https://viacep.com.br/ws/${cep}/json/`
  );

  const dadosCEP = await respostaCEP.json();

  // Monta endereço
  const endereco = `
    ${dadosCEP.logradouro},
    ${dadosCEP.localidade},
    ${dadosCEP.uf}
  `;

  // Geocodificação
  const respostaGeo = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(endereco)}`
  );

  const dadosGeo = await respostaGeo.json();
  console.log(dadosGeo);

  if (dadosGeo.length === 0) {
    alert("Localização não encontrada");
    return;
  }

  const lat = parseFloat(dadosGeo[0].lat);
  const lon = parseFloat(dadosGeo[0].lon);
  console.log(lat, lon);

  // Centraliza mapa
  map.setView([lat, lon], 13);

  // Remove marcadores antigos
  marcadores.forEach(m => map.removeLayer(m));
  marcadores = [];

  // Marcador usuário
  const marcadorUsuario = L.marker([lat, lon])
    .addTo(map)
    .bindPopup("Sua localização")
    .openPopup();

  marcadores.push(marcadorUsuario);

  // Busca pontos
  buscarPontosMaisProximos(lat, lon);
}

// Busca pontos do JSON
async function buscarPontosMaisProximos(userLat, userLon) {

  const resposta = await fetch('pontos.json');

  const pontos = await resposta.json();
  console.log(pontos);
  let menorDistancia = Infinity;
  let pontoMaisProximo = null;

  pontos.forEach(ponto => {

    const distancia = calcularDistancia(
      userLat,
      userLon,
      ponto.lat,
      ponto.lon
    );

    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      pontoMaisProximo = ponto;
    }
  });

  // Mostra todos os pontos
  pontos.forEach(ponto => {

    const marcador = L.marker([ponto.lat, ponto.lon])
      .addTo(map)
      .bindPopup(`
        <b>${ponto.nome}</b><br>
        ${ponto.endereco}<br>
        ${ponto.cidade}
      `);

    marcadores.push(marcador);
  });

  // Destaca o mais próximo
  if (pontoMaisProximo) {

    const marcadorProximo = L.marker([
      pontoMaisProximo.lat,
      pontoMaisProximo.lon
    ])
      .addTo(map)
      .bindPopup(`
        <b>Ponto mais próximo</b><br><br>
        ${pontoMaisProximo.nome}<br>
        ${pontoMaisProximo.endereco}
      `)
      .openPopup();

    marcadores.push(marcadorProximo);

    alert(
      `Ponto mais próximo:\n\n${pontoMaisProximo.nome}\nDistância aproximada: ${menorDistancia.toFixed(2)} km`
    );
  }
}

// Calcula distância em KM
function calcularDistancia(lat1, lon1, lat2, lon2) {

  const R = 6371;

  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}