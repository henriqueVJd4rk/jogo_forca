// =====================================================
//  ELEMENTOS DA TELA
// =====================================================
const setupContainer   = document.getElementById('setup-container');
const gameContainer    = document.getElementById('game-container');
const wordDisplay      = document.getElementById('word-display');
const gameMessage      = document.getElementById('game-message');
const errorCountEl     = document.getElementById('error-count');
const resetBtn         = document.getElementById('reset-btn');
const flashOverlay     = document.getElementById('flash-overlay');
const wrongLettersList = document.getElementById('wrong-letters-list');
const hintBox          = document.getElementById('hint-box');
const hintText         = document.getElementById('hint-text');

// =====================================================
//  ÁUDIO
//  👉 Substitua os atributos src nas tags <audio> do
//     index.html pelo caminho do seu arquivo de som.
//     Ex: <audio id="audio-acerto" src="sons/acerto.mp3">
// =====================================================
const audioAcerto = document.getElementById('audio-acerto');
const audioErro   = document.getElementById('audio-erro');

function tocarSom(audioEl) {
    if (!audioEl) return;
    audioEl.currentTime = 0;
    audioEl.play().catch(() => {}); // ignora erro se navegador bloquear autoplay
}

// =====================================================
//  FLASH DE FEEDBACK (verde / vermelho)
// =====================================================
function dispararFlash(tipo) { // tipo: 'green' | 'red'
    flashOverlay.classList.remove('flash-green', 'flash-red');
    // força reflow para reiniciar a animação
    void flashOverlay.offsetWidth;
    flashOverlay.classList.add(tipo === 'green' ? 'flash-green' : 'flash-red');

    // remove a classe após a animação terminar (~600ms)
    setTimeout(() => {
        flashOverlay.classList.remove('flash-green', 'flash-red');
    }, 700);
}

// =====================================================
//  PARTES DO BONECO (na ordem de derrota)
// =====================================================
const hangmanParts = ['hm-head', 'hm-body', 'hm-larm', 'hm-rarm'];

function atualizarBoneco(erros) {
    hangmanParts.forEach((id, i) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (i < erros) {
            el.classList.remove('hidden');
            el.classList.add('visible');
        } else {
            el.classList.add('hidden');
            el.classList.remove('visible');
        }
    });
}

// =====================================================
//  API
// =====================================================
const URL_API = 'https://api-palavras-8ptt.onrender.com/';

// =====================================================
//  INICIAR JOGO
// =====================================================
async function iniciarJogoBotao() {
    await iniciarJogo({ key: 'Enter' });
}

async function iniciarJogo(event) {
    if (event.key !== 'Enter') return;

    const nickname = document.getElementById('nickname-input').value.trim();
    if (!nickname) {
        alert('Preencha o nickname antes de jogar!');
        return;
    }

    const response = await fetch(`${URL_API}/iniciar`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname })
    });

    const data = await response.json();

    if (data.erro) {
        alert(data.erro);
        return;
    }

    setupContainer.classList.add('hidden');
    gameContainer.classList.remove('hidden');
    document.getElementById('player-display').innerText = data.mensagem;

    buscarPalavra();
}

// =====================================================
//  BUSCAR PALAVRA
// =====================================================
async function buscarPalavra() {
    const response = await fetch(`${URL_API}/status`, {
        credentials: 'include',
        method: 'GET'
    });

    const data = await response.json();

    wordDisplay.innerHTML = '';
    wrongLettersList.innerHTML = '';
    errorCountEl.innerText = '0';
    atualizarBoneco(0);
    hintBox.classList.add('hidden');
    hintText.innerText = '';

    for (let i = 0; i < data.qtde_caracteres; i++) {
        const span = document.createElement('span');
        span.className = 'letter-slot';
        span.id = `slot-${i}`;
        wordDisplay.appendChild(span);
    }

    // Exibe a dica, se a API retornar
    if (data.dica) {
        hintText.innerText = data.dica;
        hintBox.classList.remove('hidden');
    }
}

// =====================================================
//  TENTAR LETRA
// =====================================================
const letrasErradas = new Set();

async function tentarLetra(event) {
    if (event.key !== 'Enter') return;

    const input     = document.getElementById('letter-input');
    const caractere = input.value.trim();
    input.value = '';
    input.focus();

    if (!caractere) {
        alert('Digite um caractere para jogar!');
        return;
    }

    const response = await fetch(`${URL_API}/tentativa`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caractere })
    });

    const data = await response.json();

    // Revela letras acertadas
    data.posicoes.forEach(pos => {
        const slot = document.getElementById(`slot-${pos}`);
        slot.innerText = caractere;
        slot.classList.add('revealed');
    });

    // Acerto ou erro?
    const acertou = data.posicoes.length > 0;

    if (acertou) {
        tocarSom(audioAcerto);
        dispararFlash('green');
    } else {
        tocarSom(audioErro);
        dispararFlash('red');

        // Adiciona letra na lista de erradas (sem repetir)
        const letraUp = caractere.toUpperCase();
        if (!letrasErradas.has(letraUp)) {
            letrasErradas.add(letraUp);
            const li = document.createElement('li');
            li.textContent = letraUp;
            wrongLettersList.appendChild(li);
        }
    }

    // Atualiza erros e boneco
    const erros = Number(data.erros_atuais);
    errorCountEl.innerText = erros;
    atualizarBoneco(erros);

    // Mensagem
    gameMessage.innerText = data.mensagem;
    gameMessage.className = 'game-message';

    // Fim de jogo
    if (data.status_jogo !== 'Jogando') {
        resetBtn.classList.remove('hidden');

        if (data.status_jogo === 'Derrota') {
            gameMessage.classList.add('lose');
        } else {
            gameMessage.classList.add('win');
        }

        document.getElementById('letter-input').disabled = true;
    }
}

// =====================================================
//  REINICIAR
// =====================================================
function reiniciarJogo() {
    location.reload();
}

