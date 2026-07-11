/* js/pets.js */

window.pacientesCached = [];
window.proprietariosCached = [];
window.editingPetId = null;

document.addEventListener("DOMContentLoaded", () => {
    initPetsPage();
});

/**
 * Inicialização da página de Pets
 */
function initPetsPage() {
    // 1. Carrega e lista os pets cadastrados na API
    renderizarTabelaPets();

    // 2. Popula o seletor de proprietários
    popularDonoDropdown();

    // 3. Configura a submissão do formulário de pets
    const formPet = document.getElementById("form-pet");
    if (formPet) {
        formPet.addEventListener("submit", (e) => {
            e.preventDefault();
            salvarNovoPet();
        });
    }
}

/**
 * Controla a alternância visual das abas
 */
function switchTab(tabId) {
    document.querySelectorAll(".tab-content").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));

    document.getElementById(tabId).classList.add("active");
    
    const btnAtivo = Array.from(document.querySelectorAll(".tab-btn")).find(btn => 
        (tabId === 'tab-listar' && btn.innerText.includes('Listagem')) ||
        (tabId === 'tab-cadastrar' && btn.innerText.includes('Novo') || btn.innerText.includes('Editar'))
    );
    
    if (btnAtivo) {
        btnAtivo.classList.add("active");
    }

    if (tabId === 'tab-cadastrar') {
        popularDonoDropdown();
    }
    
    if (tabId === 'tab-listar') {
        renderizarTabelaPets();
        limparAlertas();
        limparFormularioPet();
    }
}

/**
 * Alimenta o select dropdown de Proprietários com a lista vinda da API
 */
async function popularDonoDropdown() {
    const selectDono = document.getElementById("proprietario-cpf");
    if (!selectDono) return;

    selectDono.innerHTML = "<option value=''>Carregando proprietários...</option>";
    
    try {
        const proprietarios = await buscarProprietarios();
        window.proprietariosCached = proprietarios || [];

        selectDono.innerHTML = "";

        if (window.proprietariosCached.length === 0) {
            const option = document.createElement("option");
            option.value = "";
            option.innerText = "Nenhum proprietário cadastrado! Crie um cliente primeiro.";
            option.disabled = true;
            option.selected = true;
            selectDono.appendChild(option);
            return;
        }

        const optionPadrao = document.createElement("option");
        optionPadrao.value = "";
        optionPadrao.innerText = "Selecione o proprietário...";
        selectDono.appendChild(optionPadrao);

        window.proprietariosCached.forEach(cliente => {
            const option = document.createElement("option");
            option.value = cliente.cpf;
            option.innerText = `${cliente.nome} (CPF: ${cliente.cpf.slice(0,3)}.***.***-${cliente.cpf.slice(-2)})`;
            selectDono.appendChild(option);
        });

        // Se estivermos editando, re-seleciona o valor correspondente
        if (window.editingPetId) {
            const pet = window.pacientesCached.find(p => p.id === window.editingPetId);
            if (pet && pet.proprietario) {
                selectDono.value = pet.proprietario.cpf;
            }
        }

    } catch (error) {
        selectDono.innerHTML = "<option value=''>Erro ao carregar proprietários</option>";
        console.error(error);
    }
}

/**
 * Renderiza a listagem de pets consultando a API Paciente
 */
async function renderizarTabelaPets() {
    const tbody = document.querySelector("#table-pets tbody");
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="spinner-inline btn-secondary"></div> Carregando pacientes da API...</td></tr>`;

    try {
        const pets = await buscarPacientes();
        window.pacientesCached = pets || [];

        tbody.innerHTML = "";

        if (window.pacientesCached.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 14c2.76 0 5-2.24 5-5S14.76 4 12 4 7 6.24 7 9s2.24 5 5 5z"/>
                        </svg>
                        <p>Nenhum paciente (pet) cadastrado no sistema.</p>
                    </td>
                </tr>`;
            return;
        }

        window.pacientesCached.forEach(pet => {
            const donoNome = pet.proprietario ? pet.proprietario.nome : "Sem Dono Vinculado";
            const donoContato = pet.proprietario ? pet.proprietario.tel : "Não informado";

            let especieTraduzida = "Outro";
            if (pet.especie === 'dog') especieTraduzida = 'Cão';
            else if (pet.especie === 'cat') especieTraduzida = 'Gato';
            else if (pet.especie === 'bird') especieTraduzida = 'Ave';

            // Mapeia sexo
            let sexoFormatado = "N/I";
            if (pet.sexo === 'M') sexoFormatado = 'Macho';
            else if (pet.sexo === 'F') sexoFormatado = 'Fêmea';

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="cell-bold">${pet.nomePet}</td>
                <td><span class="badge badge-${pet.especie || 'other'}">${especieTraduzida}</span></td>
                <td>${pet.raca || 'Sem raça definida'}</td>
                <td>
                    ${pet.idade} anos / ${sexoFormatado}
                    <div class="cell-subtext">Peso: ${pet.peso} kg</div>
                </td>
                <td>
                    <span class="cell-bold">${donoNome}</span>
                    <div class="cell-subtext">${donoContato}</div>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" onclick="carregarPetParaEdicao(${pet.id})" title="Editar pet">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn-table btn-table-danger" onclick="excluirPet(${pet.id})" title="Excluir pet">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                <line x1="10" y1="11" x2="10" y2="17"/>
                                <line x1="14" y1="11" x2="14" y2="17"/>
                            </svg>
                        </button>
                    </div>
                </td>
            `;
            
            tbody.appendChild(tr);
        });

    } catch (error) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <p style="color: var(--color-error); font-weight: 600;">Falha ao carregar pacientes do servidor.</p>
                    <p style="font-size: 0.85rem; margin-top: 5px;">${error.message}</p>
                </td>
            </tr>`;
    }
}

/**
 * Remove um paciente da API
 */
async function excluirPet(id) {
    if (confirm("Tem certeza que deseja excluir o prontuário deste paciente?")) {
        try {
            await excluirPaciente(id);
            exibirAlertaGlobal("Paciente excluído com sucesso!", "success");
            renderizarTabelaPets();
        } catch (error) {
            exibirAlertaGlobal(`Erro ao excluir prontuário: ${error.message}`, "error");
        }
    }
}

/**
 * Carrega os dados de um pet no formulário para edição
 */
function carregarPetParaEdicao(id) {
    const pet = window.pacientesCached.find(p => p.id === id);
    if (!pet) return;

    window.editingPetId = id;

    // Popula campos
    document.getElementById("nome-pet").value = pet.nomePet || "";
    document.getElementById("especie").value = pet.especie || "";
    document.getElementById("raca").value = pet.raca || "";
    document.getElementById("idade").value = pet.idade || 0;
    document.getElementById("peso").value = pet.peso || 0;
    document.getElementById("sexo").value = pet.sexo || "";

    // Foca o select do proprietário e busca CPF associado
    const selectDono = document.getElementById("proprietario-cpf");
    if (selectDono && pet.proprietario) {
        selectDono.value = pet.proprietario.cpf;
    }

    // Altera interface visual
    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar Ficha do Paciente
        `;
    }

    const submitBtn = document.querySelector("#form-pet button[type='submit']");
    if (submitBtn) {
        submitBtn.innerText = "Atualizar Paciente";
    }

    switchTab("tab-cadastrar");
}

function limparFormularioPet() {
    const form = document.getElementById("form-pet");
    if (form) {
        form.reset();
        
        document.querySelectorAll(".form-group").forEach(group => {
            group.classList.remove("error");
        });

        window.editingPetId = null;

        const cardTitle = document.querySelector(".card-title");
        if (cardTitle) {
            cardTitle.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 14c2.76 0 5-2.24 5-5S14.76 4 12 4 7 6.24 7 9s2.24 5 5 5z"/>
                    <path d="M12 18c-4.42 0-8 2.69-8 6h16c0-3.31-3.58-6-8-6z"/>
                </svg>
                Ficha Clínica e Cadastral do Paciente
            `;
        }

        const submitBtn = document.querySelector("#form-pet button[type='submit']");
        if (submitBtn) {
            submitBtn.innerText = "Salvar Paciente";
        }
    }
}

/**
 * Valida o formulário e envia POST ou PUT de pet para a API
 */
async function salvarNovoPet() {
    const form = document.getElementById("form-pet");
    let formValido = true;

    // Adicionado "sexo" na validação obrigatória
    const camposObrigatorios = ["nome-pet", "especie", "raca", "idade", "peso", "sexo", "proprietario-cpf"];

    camposObrigatorios.forEach(id => {
        const campo = document.getElementById(id);
        const grupo = campo.parentElement;

        if (!campo.value.trim()) {
            grupo.classList.add("error");
            formValido = false;
        } else {
            grupo.classList.remove("error");
        }
    });

    if (!formValido) {
        exibirAlertaGlobal("Por favor, preencha todos os campos obrigatórios.", "error");
        return;
    }

    const cpfDonoSelecionado = document.getElementById("proprietario-cpf").value;
    const proprietarioCompletoObj = window.proprietariosCached.find(c => c.cpf === cpfDonoSelecionado);

    if (!proprietarioCompletoObj) {
        exibirAlertaGlobal("Proprietário selecionado inválido.", "error");
        return;
    }

    // Payload estruturado conforme novo Swagger (com propriedade 'sexo')
    const pacienteData = {
        nomePet: document.getElementById("nome-pet").value.trim(),
        especie: document.getElementById("especie").value,
        raca: document.getElementById("raca").value.trim(),
        idade: parseInt(document.getElementById("idade").value, 10), // int32
        peso: parseFloat(document.getElementById("peso").value), // double
        sexo: document.getElementById("sexo").value,
        proprietario: proprietarioCompletoObj
    };

    const submitBtn = document.querySelector("#form-pet button[type='submit']");
    const originalText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = "Processando...";

    try {
        if (window.editingPetId) {
            pacienteData.id = window.editingPetId;
            await atualizarPaciente(window.editingPetId, pacienteData);
            exibirAlertaGlobal("Paciente atualizado com sucesso!", "success");
        } else {
            await criarPaciente(pacienteData);
            exibirAlertaGlobal("Paciente cadastrado com sucesso!", "success");
        }

        limparFormularioPet();

        setTimeout(() => {
            switchTab("tab-listar");
        }, 1500);

    } catch (error) {
        exibirAlertaGlobal(`Erro ao salvar prontuário: ${error.message}`, "error");
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = originalText;
    }
}

function exibirAlertaGlobal(mensagem, tipo) {
    const alerta = document.getElementById("global-alert");
    if (!alerta) return;

    alerta.className = `alert-banner ${tipo}`;
    
    let icone = "";
    if (tipo === "error") {
        icone = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
        `;
    } else if (tipo === "success") {
        icone = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12"/>
            </svg>
        `;
    }

    alerta.innerHTML = `${icone} <span>${mensagem}</span>`;
    alerta.style.display = "flex";

    setTimeout(() => {
        alerta.style.display = "none";
    }, 5000);
}

function limparAlertas() {
    const alerta = document.getElementById("global-alert");
    if (alerta) {
        alerta.style.display = "none";
    }
}
