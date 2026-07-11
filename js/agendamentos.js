/* js/agendamentos.js */

window.agendamentosCached = [];
window.pacientesCached = [];
window.profissionaisCached = [];
window.editingProtocolo = null;

document.addEventListener("DOMContentLoaded", () => {
    initAgendamentosPage();
});

/**
 * Inicialização da página de Agendamentos
 */
function initAgendamentosPage() {
    // 1. Carrega e lista os agendamentos cadastrados na API
    renderizarTabelaAgendamentos();

    // 2. Popula seletores
    popularPetDropdown();
    popularProfissionalDropdown();

    // 3. Configura a submissão do formulário de agendamento
    const formAgendamento = document.getElementById("form-agendamento");
    if (formAgendamento) {
        formAgendamento.addEventListener("submit", (e) => {
            e.preventDefault();
            salvarNovoAgendamento();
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
        (tabId === 'tab-listar' && btn.innerText.includes('Agenda')) ||
        (tabId === 'tab-cadastrar' && btn.innerText.includes('Agendar') || btn.innerText.includes('Editar'))
    );
    
    if (btnAtivo) {
        btnAtivo.classList.add("active");
    }

    if (tabId === 'tab-cadastrar') {
        popularPetDropdown();
        popularProfissionalDropdown();
    }
    
    if (tabId === 'tab-listar') {
        renderizarTabelaAgendamentos();
        limparAlertas();
        limparFormularioAgendamento();
    }
}

/**
 * Alimenta o select dropdown de Pacientes (Pets) com os dados da API
 */
async function popularPetDropdown() {
    const selectPet = document.getElementById("pet-id");
    if (!selectPet) return;

    selectPet.innerHTML = "<option value=''>Carregando pacientes...</option>";
    
    try {
        const pacientes = await buscarPacientes();
        window.pacientesCached = pacientes || [];

        selectPet.innerHTML = "";

        if (window.pacientesCached.length === 0) {
            const option = document.createElement("option");
            option.value = "";
            option.innerText = "Nenhum pet cadastrado! Crie um pet primeiro.";
            option.disabled = true;
            option.selected = true;
            selectPet.appendChild(option);
            return;
        }

        const optionPadrao = document.createElement("option");
        optionPadrao.value = "";
        optionPadrao.innerText = "Selecione o paciente (Pet)...";
        selectPet.appendChild(optionPadrao);

        window.pacientesCached.forEach(pet => {
            const donoNome = pet.proprietario ? pet.proprietario.nome : "Sem Dono";
            const option = document.createElement("option");
            option.value = pet.id;
            option.innerText = `${pet.nomePet} (Dono: ${donoNome})`;
            selectPet.appendChild(option);
        });

        // Se estivermos editando, re-seleciona
        if (window.editingProtocolo) {
            const agend = window.agendamentosCached.find(a => a.protocolo === window.editingProtocolo);
            if (agend && agend.paciente) {
                selectPet.value = agend.paciente.id;
            }
        }

    } catch (error) {
        selectPet.innerHTML = "<option value=''>Erro ao carregar pacientes</option>";
        console.error(error);
    }
}

/**
 * Alimenta o select dropdown de Profissionais.
 * Se o banco de dados estiver vazio, insere profissionais padrão automaticamente (Auto-Seeding).
 */
async function popularProfissionalDropdown() {
    const selectProfissional = document.getElementById("profissional-id");
    if (!selectProfissional) return;

    selectProfissional.innerHTML = "<option value=''>Carregando profissionais...</option>";
    
    try {
        let profissionais = await buscarProfissionais();
        
        // Auto-Seeding: Se não houver nenhum profissional cadastrado na API,
        // cadastra dois profissionais padrão automaticamente para possibilitar o agendamento
        if (!profissionais || profissionais.length === 0) {
            console.log("Nenhum profissional cadastrado. Executando auto-seeding de profissionais...");
            const profissional1 = {
                nomeProfissional: "Dr. André Rezende",
                tel: "(11) 99999-8888",
                email: "andre.rezende@agnade.com",
                especialidade: "Clínico Geral",
                crmv: "CRMV-SP 12345",
                turno: "Diurno"
            };
            const profissional2 = {
                nomeProfissional: "Dra. Paula Souza",
                tel: "(11) 98888-7777",
                email: "paula.souza@agnade.com",
                especialidade: "Pediatria Veterinária",
                crmv: "CRMV-SP 67890",
                turno: "Noturno"
            };
            
            // Cadastra concorrentemente
            await Promise.all([
                criarProfissional(profissional1),
                criarProfissional(profissional2)
            ]);
            
            // Busca novamente a lista atualizada
            profissionais = await buscarProfissionais();
        }

        window.profissionaisCached = profissionais || [];

        selectProfissional.innerHTML = "";

        const optionPadrao = document.createElement("option");
        optionPadrao.value = "";
        optionPadrao.innerText = "Selecione o profissional (Veterinário)...";
        selectProfissional.appendChild(optionPadrao);

        window.profissionaisCached.forEach(prof => {
            const option = document.createElement("option");
            option.value = prof.id;
            option.innerText = `${prof.nomeProfissional} (${prof.especialidade} / ${prof.crmv})`;
            selectProfissional.appendChild(option);
        });

        // Se estivermos editando, re-seleciona
        if (window.editingProtocolo) {
            const agend = window.agendamentosCached.find(a => a.protocolo === window.editingProtocolo);
            if (agend && agend.profissional) {
                selectProfissional.value = agend.profissional.id;
            }
        }

    } catch (error) {
        selectProfissional.innerHTML = "<option value=''>Erro ao carregar profissionais</option>";
        console.error(error);
    }
}

/**
 * Renderiza a listagem de agendamentos na tabela obtendo dados da API
 */
async function renderizarTabelaAgendamentos() {
    const tbody = document.querySelector("#table-agendamentos tbody");
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" class="empty-state"><div class="spinner-inline btn-secondary"></div> Carregando agendamentos da API...</td></tr>`;

    try {
        const agendamentos = await buscarAgendamentos();
        window.agendamentosCached = agendamentos || [];

        tbody.innerHTML = "";

        if (window.agendamentosCached.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                            <line x1="16" y1="2" x2="16" y2="6"/>
                            <line x1="8" y1="2" x2="8" y2="6"/>
                        </svg>
                        <p>Nenhum agendamento de consulta registrado na API.</p>
                    </td>
                </tr>`;
            return;
        }

        // Ordena por data/hora
        const ordenados = [...window.agendamentosCached].sort((a, b) => {
            const dataA = new Date(a.dataAgendamento);
            const dataB = new Date(b.dataAgendamento);
            return dataA - dataB;
        });

        ordenados.forEach(agend => {
            const petNome = agend.paciente ? agend.paciente.nomePet : "Paciente não encontrado";
            const donoNome = agend.paciente && agend.paciente.proprietario ? agend.paciente.proprietario.nome : "Sem proprietário";
            const profNome = agend.profissional ? agend.profissional.nomeProfissional : "Sem veterinário";
            const profCrmv = agend.profissional ? agend.profissional.crmv : "";

            // Trata e formata a Data (ISO string)
            let dataFormatada = "";
            let horaFormatada = "";
            
            try {
                if (agend.dataAgendamento) {
                    const dataObj = new Date(agend.dataAgendamento);
                    // Formata para o timezone local do usuário
                    dataFormatada = dataObj.toLocaleDateString('pt-BR');
                }
                if (agend.horaAgendamento) {
                    const horaObj = new Date(agend.horaAgendamento);
                    // Extrai horas e minutos da string ISO ou local formatada
                    const horas = String(horaObj.getHours()).padStart(2, '0');
                    const minutos = String(horaObj.getMinutes()).padStart(2, '0');
                    horaFormatada = `${horas}:${minutos}`;
                }
            } catch (e) {
                dataFormatada = agend.dataAgendamento;
                horaFormatada = agend.horaAgendamento;
            }

            // Tipo de Consulta formatado
            let tipoFormatado = agend.tipoConsulta || "Consulta";
            if (agend.tipoConsulta === "rotina") tipoFormatado = "Rotina";
            else if (agend.tipoConsulta === "vacina") tipoFormatado = "Vacina";
            else if (agend.tipoConsulta === "emergência") tipoFormatado = "Emergência";
            else if (agend.tipoConsulta === "retorno") tipoFormatado = "Retorno";

            // Status
            const statusStr = agend.statusInicial || "agendado";

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td class="cell-bold" style="font-family: monospace; font-size: 0.8rem; color: var(--color-primary);">${agend.protocolo || 'N/A'}</td>
                <td>
                    <span class="cell-bold">${dataFormatada}</span>
                    <div class="cell-subtext">Horário: ${horaFormatada}</div>
                </td>
                <td>
                    <span class="cell-bold">${petNome}</span>
                    <div class="cell-subtext">Dono: ${donoNome}</div>
                </td>
                <td>
                    <span class="cell-bold">${profNome}</span>
                    <div class="cell-subtext">${profCrmv}</div>
                </td>
                <td>
                    <span class="cell-bold" style="text-transform: capitalize;">${tipoFormatado}</span>
                    <div class="cell-subtext" style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${agend.observacao || ''}">
                        ${agend.observacao || 'Sem observações'}
                    </div>
                </td>
                <td><span class="badge badge-status-${statusStr}">${statusStr}</span></td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" onclick="carregarAgendamentoParaEdicao('${agend.protocolo}')" title="Editar agendamento">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn-table btn-table-danger" onclick="excluirAgendamentoCli('${agend.protocolo}')" title="Excluir consulta">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"/>
                                <line x1="6" y1="6" x2="18" y2="18"/>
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
                <td colspan="7" class="empty-state">
                    <p style="color: var(--color-error); font-weight: 600;">Falha ao carregar agendamentos do servidor.</p>
                    <p style="font-size: 0.85rem; margin-top: 5px;">${error.message}</p>
                </td>
            </tr>`;
    }
}

/**
 * Remove/cancela uma consulta na API
 */
async function excluirAgendamentoCli(protocolo) {
    if (confirm(`Deseja realmente cancelar e excluir o agendamento ${protocolo}?`)) {
        try {
            await excluirAgendamento(protocolo);
            exibirAlertaGlobal("Agendamento cancelado com sucesso!", "success");
            renderizarTabelaAgendamentos();
        } catch (error) {
            exibirAlertaGlobal(`Erro ao cancelar agendamento: ${error.message}`, "error");
        }
    }
}

/**
 * Carrega os dados de um agendamento no formulário para edição
 */
function carregarAgendamentoParaEdicao(protocolo) {
    const agend = window.agendamentosCached.find(a => a.protocolo === protocolo);
    if (!agend) return;

    window.editingProtocolo = protocolo;

    // Converte a string ISO date-time do backend de volta para os inputs de data e hora do navegador
    try {
        if (agend.dataAgendamento) {
            const dataObj = new Date(agend.dataAgendamento);
            const ano = dataObj.getFullYear();
            const mes = String(dataObj.getMonth() + 1).padStart(2, '0');
            const dia = String(dataObj.getDate()).padStart(2, '0');
            document.getElementById("data").value = `${ano}-${mes}-${dia}`;
        }
        
        if (agend.horaAgendamento) {
            const horaObj = new Date(agend.horaAgendamento);
            const horas = String(horaObj.getHours()).padStart(2, '0');
            const minutos = String(horaObj.getMinutes()).padStart(2, '0');
            document.getElementById("horario").value = `${horas}:${minutos}`;
        }
    } catch (e) {
        console.error("Erro ao tratar datas para edição:", e);
    }

    // Seleciona Pet e Profissional
    if (agend.paciente) {
        document.getElementById("pet-id").value = agend.paciente.id;
    }
    if (agend.profissional) {
        document.getElementById("profissional-id").value = agend.profissional.id;
    }

    document.getElementById("tipo").value = agend.tipoConsulta || "";
    document.getElementById("status").value = agend.statusInicial || "agendado";
    document.getElementById("observacao").value = agend.observacao || "";

    // Altera interface visual
    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar Agendamento (Protocolo: ${protocolo})
        `;
    }

    const submitBtn = document.querySelector("#form-agendamento button[type='submit']");
    if (submitBtn) {
        submitBtn.innerText = "Atualizar Consulta";
    }

    switchTab("tab-cadastrar");
}

function limparFormularioAgendamento() {
    const form = document.getElementById("form-agendamento");
    if (form) {
        form.reset();
        
        document.querySelectorAll(".form-group").forEach(group => {
            group.classList.remove("error");
        });

        window.editingProtocolo = null;

        const cardTitle = document.querySelector(".card-title");
        if (cardTitle) {
            cardTitle.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                    <line x1="16" y1="2" x2="16" y2="6"/>
                    <line x1="8" y1="2" x2="8" y2="6"/>
                    <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                Marcar Nova Consulta Médica
            `;
        }

        const submitBtn = document.querySelector("#form-agendamento button[type='submit']");
        if (submitBtn) {
            submitBtn.innerText = "Confirmar Agendamento";
        }
    }
}

/**
 * Valida o formulário e envia POST ou PUT de agendamento para a API
 */
async function salvarNovoAgendamento() {
    const form = document.getElementById("form-agendamento");
    let formValido = true;

    const camposObrigatorios = ["data", "horario", "pet-id", "profissional-id", "tipo", "status"];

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

    const petId = parseInt(document.getElementById("pet-id").value, 10);
    const profId = parseInt(document.getElementById("profissional-id").value, 10);

    const petObj = window.pacientesCached.find(p => p.id === petId);
    const profObj = window.profissionaisCached.find(p => p.id === profId);

    if (!petObj || !profObj) {
        exibirAlertaGlobal("Paciente ou Profissional selecionado inválido.", "error");
        return;
    }

    // Prepara as datas formatando para ISO 8601 exigido por APIs C#
    const dataVal = document.getElementById("data").value; // YYYY-MM-DD
    const horaVal = document.getElementById("horario").value; // HH:MM
    
    // Combina e gera strings ISO válidas
    const dataAgendamentoISO = `${dataVal}T00:00:00.000Z`;
    const horaAgendamentoISO = `${dataVal}T${horaVal}:00.000Z`;

    // Payload de Agenda
    const agendamentoData = {
        dataAgendamento: dataAgendamentoISO,
        horaAgendamento: horaAgendamentoISO,
        paciente: petObj,
        profissional: profObj,
        tipoConsulta: document.getElementById("tipo").value,
        statusInicial: document.getElementById("status").value,
        observacao: document.getElementById("observacao").value.trim()
    };

    const submitBtn = document.querySelector("#form-agendamento button[type='submit']");
    const originalText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = "Processando...";

    try {
        if (window.editingProtocolo) {
            // Edição: PUT
            agendamentoData.protocolo = window.editingProtocolo;
            await atualizarAgendamento(window.editingProtocolo, agendamentoData);
            exibirAlertaGlobal("Consulta atualizada com sucesso!", "success");
        } else {
            // Cadastro: POST
            // O backend gera o protocolo automaticamente, mas passamos null ou omitimos no cadastro
            agendamentoData.protocolo = "";
            await criarAgendamento(agendamentoData);
            exibirAlertaGlobal("Consulta agendada com sucesso!", "success");
        }

        limparFormularioAgendamento();

        setTimeout(() => {
            switchTab("tab-listar");
        }, 1500);

    } catch (error) {
        exibirAlertaGlobal(`Erro ao agendar consulta: ${error.message}`, "error");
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
