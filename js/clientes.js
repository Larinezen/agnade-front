/* js/clientes.js */

// Armazena os dados buscados da API para consulta rápida
window.proprietariosCached = [];
window.pacientesCached = [];
window.editingCpf = null;

document.addEventListener("DOMContentLoaded", () => {
    initClientesPage();
});

/**
 * Inicialização da página de Clientes
 */
function initClientesPage() {
    // 1. Carrega e lista os clientes em tempo real da API
    renderizarTabelaClientes();

    // 2. Configura a busca de CEP
    const cepInput = document.getElementById("cep");
    const btnBuscarCep = document.getElementById("btn-buscar-cep");

    if (cepInput && btnBuscarCep) {
        btnBuscarCep.addEventListener("click", () => executarBuscaCep());
        cepInput.addEventListener("blur", () => {
            const valor = cepInput.value.replace(/\D/g, "");
            if (valor.length === 8) {
                executarBuscaCep();
            }
        });

        // Formata o CEP digitado (#####-###)
        cepInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/\D/g, "");
            if (value.length > 5) {
                value = `${value.slice(0, 5)}-${value.slice(5, 8)}`;
            }
            e.target.value = value;
        });
    }

    // 3. Mascara de CPF (###.###.###-##)
    const cpfInput = document.getElementById("cpf");
    if (cpfInput) {
        cpfInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/\D/g, "");
            if (value.length > 9) {
                value = `${value.slice(0, 3)}.${value.slice(3, 6)}.${value.slice(6, 9)}-${value.slice(9, 11)}`;
            } else if (value.length > 6) {
                value = `${value.slice(0, 3)}.${value.slice(3, 6)}.${value.slice(6, 9)}`;
            } else if (value.length > 3) {
                value = `${value.slice(0, 3)}.${value.slice(3, 6)}`;
            }
            e.target.value = value;
        });
    }

    // 4. Mascara de Telefone ((##) #####-####)
    const telInput = document.getElementById("telefone");
    if (telInput) {
        telInput.addEventListener("input", (e) => {
            let value = e.target.value.replace(/\D/g, "");
            if (value.length > 10) {
                value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7, 11)}`;
            } else if (value.length > 5) {
                value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6, 10)}`;
            } else if (value.length > 2) {
                value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}`;
            } else if (value.length > 0) {
                value = `(${value.slice(0, 2)}`;
            }
            e.target.value = value;
        });
    }

    // 5. Configura a submissão do formulário de cadastro
    const formCliente = document.getElementById("form-cliente");
    if (formCliente) {
        formCliente.addEventListener("submit", (e) => {
            e.preventDefault();
            salvarNovoCliente();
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

    if (tabId === 'tab-listar') {
        renderizarTabelaClientes();
        limparAlertas();
        limparFormulario();
    }
}

/**
 * Executa a busca do CEP usando a API backend Agnade
 */
async function executarBuscaCep() {
    const cepInput = document.getElementById("cep");
    const cepContainer = document.getElementById("cep-container");
    const btnBuscar = document.getElementById("btn-buscar-cep");
    
    const cepValor = cepInput.value;
    const cepLimpo = cepValor.replace(/\D/g, "");

    if (!cepLimpo || cepLimpo.length !== 8) {
        exibirErroCep("CEP deve conter 8 dígitos.");
        return;
    }

    limparErroCep();
    cepContainer.classList.add("searching");
    cepInput.disabled = true;
    btnBuscar.disabled = true;
    toggleCamposEndereco(true);

    try {
        const dados = await buscarCep(cepLimpo);

        // Preenche com o mapeamento correto do Swagger (cidade/estado)
        document.getElementById("logradouro").value = dados.logradouro || "";
        document.getElementById("bairro").value = dados.bairro || "";
        // ViaCEP usa 'localidade' para cidade; backend pode usar 'cidade' — aceitar ambos
        document.getElementById("cidade").value = dados.localidade || dados.cidade || "";
        // Normaliza campo UF: aceita 'uf', 'estado', 'UF' ou 'sigla', força uppercase e limita a 2 caracteres
        const ufRaw = (dados.uf || dados.estado || dados.UF || dados.sigla || "").toString();
        document.getElementById("estado").value = ufRaw.trim().toUpperCase().slice(0, 2);
        
        document.getElementById("numero").focus();

    } catch (error) {
        exibirErroCep(error.message);
        document.getElementById("logradouro").value = "";
        document.getElementById("bairro").value = "";
        document.getElementById("cidade").value = "";
        document.getElementById("estado").value = "";
    } finally {
        cepContainer.classList.remove("searching");
        cepInput.disabled = false;
        btnBuscar.disabled = false;
        toggleCamposEndereco(false);
    }
}

function toggleCamposEndereco(bloquear) {
    const campos = ["logradouro", "bairro", "cidade", "estado"];
    campos.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = bloquear;
    });
}

function exibirErroCep(mensagem) {
    const cepGroup = document.getElementById("cep-container").parentElement;
    const cepError = document.getElementById("cep-error");
    cepGroup.classList.add("error");
    if (cepError) {
        cepError.innerText = mensagem;
        cepError.style.display = "block";
    }
}

function limparErroCep() {
    const cepGroup = document.getElementById("cep-container").parentElement;
    const cepError = document.getElementById("cep-error");
    cepGroup.classList.remove("error");
    if (cepError) {
        cepError.style.display = "none";
    }
}

/**
 * Renderiza a listagem de Proprietários consumindo a API REST
 */
async function renderizarTabelaClientes() {
    const tbody = document.querySelector("#table-clientes tbody");
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" class="empty-state"><div class="spinner-inline btn-secondary"></div> Carregando clientes da API...</td></tr>`;
    
    try {
        // Busca Proprietários e Pacientes concorrentemente da API
        const [proprietarios, pacientes] = await Promise.all([
            buscarProprietarios(),
            buscarPacientes().catch(() => []) // se falhar pacotes, retorna vazio
        ]);

        window.proprietariosCached = proprietarios || [];
        window.pacientesCached = pacientes || [];

        tbody.innerHTML = "";

        if (window.proprietariosCached.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                        </svg>
                        <p>Nenhum proprietário cadastrado no banco de dados.</p>
                    </td>
                </tr>`;
            return;
        }

        window.proprietariosCached.forEach(cliente => {
            const tr = document.createElement("tr");
            tr.id = `row-cliente-${cliente.cpf}`;
            
            // Filtra os pets associados por CPF do proprietário
            const petsDono = window.pacientesCached.filter(p => p.proprietario && p.proprietario.cpf === cliente.cpf);
            const totalPets = petsDono.length;
            
            tr.innerHTML = `
                <td>
                    <button class="btn-table" onclick="togglePetsDetails('${cliente.cpf}')" title="Ver Pets Vinculados" id="btn-toggle-${cliente.cpf}">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="6 9 12 15 18 9"/>
                        </svg>
                    </button>
                </td>
                <td class="cell-bold">
                    ${cliente.nome}
                    <div class="cell-subtext">CPF: ${cliente.cpf.slice(0,3)}.***.***-${cliente.cpf.slice(-2)} | ${totalPets} pet(s)</div>
                </td>
                <td>${cliente.tel || 'Não informado'}</td>
                <td>${cliente.email || 'Não informado'}</td>
                <td>${cliente.cidade || ''} - ${cliente.estado || ''}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-table" onclick="carregarClienteParaEdicao('${cliente.cpf}')" title="Editar proprietário">
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn-table btn-table-danger" onclick="excluirCliente('${cliente.cpf}')" title="Excluir proprietário">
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
                    <p style="color: var(--color-error); font-weight: 600;">Falha de comunicação com a API backend.</p>
                    <p style="font-size: 0.85rem; margin-top: 5px;">${error.message}</p>
                </td>
            </tr>`;
    }
}

/**
 * Mostra os pets vinculados ao Proprietário na listagem
 */
function togglePetsDetails(clienteCpf) {
    const parentRow = document.getElementById(`row-cliente-${clienteCpf}`);
    const toggleBtn = document.getElementById(`btn-toggle-${clienteCpf}`);
    const detailRowId = `detail-row-${clienteCpf}`;
    let detailRow = document.getElementById(detailRowId);
    
    if (detailRow) {
        detailRow.remove();
        toggleBtn.style.transform = "rotate(0deg)";
        return;
    }
    
    toggleBtn.style.transform = "rotate(180deg)";
    
    // Filtra pets do cache utilizando CPF
    const petsDono = window.pacientesCached.filter(p => p.proprietario && p.proprietario.cpf === clienteCpf);
    
    detailRow = document.createElement("tr");
    detailRow.id = detailRowId;
    detailRow.className = "expanded-row-details";
    
    let petsHTML = "";
    if (petsDono.length === 0) {
        petsHTML = `
            <div style="font-size: 0.85rem; color: var(--color-text-muted);">
                Nenhum pet cadastrado para este proprietário. 
                <a href="pets.html" style="color: var(--color-primary); font-weight: 600; text-decoration: none; margin-left: 5px;">
                    Cadastrar Pet →
                </a>
            </div>
        `;
    } else {
        petsHTML = `<ul class="pets-list-mini">`;
        petsDono.forEach(pet => {
            petsHTML += `
                <li class="pet-card-mini">
                    <svg class="pet-icon" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 14c2.76 0 5-2.24 5-5S14.76 4 12 4 7 6.24 7 9s2.24 5 5 5z"/>
                        <path d="M12 18c-4.42 0-8 2.69-8 6h16c0-3.31-3.58-6-8-6z"/>
                    </svg>
                    <strong>${pet.nomePet}</strong> 
                    <span class="badge badge-${pet.especie || 'other'}">${pet.especie === 'dog' ? 'Cão' : pet.especie === 'cat' ? 'Gato' : pet.especie === 'bird' ? 'Ave' : 'Outro'}</span>
                    <span>(${pet.raca || 'S/R'} / ${pet.idade} anos / ${pet.peso}kg / ${pet.sexo === 'M' ? 'Macho' : pet.sexo === 'F' ? 'Fêmea' : 'N/I'})</span>
                </li>
            `;
        });
        petsHTML += `</ul>`;
    }
    
    detailRow.innerHTML = `
        <td colspan="6">
            <div style="padding: var(--spacing-sm) var(--spacing-md);">
                <h4 style="font-size: 0.8rem; text-transform: uppercase; color: var(--color-text-muted); margin-bottom: var(--spacing-xs);">
                    Prontuários Associados (Pets):
                </h4>
                ${petsHTML}
            </div>
        </td>
    `;
    
    parentRow.parentNode.insertBefore(detailRow, parentRow.nextSibling);
}

/**
 * Remove um Proprietário chamando o DELETE na API
 */
async function excluirCliente(cpf) {
    if (confirm("Deseja realmente excluir este proprietário? Pacientes associados a ele no banco de dados podem ser afetados.")) {
        try {
            await excluirProprietario(cpf);
            exibirAlertaGlobal("Proprietário excluído com sucesso!", "success");
            renderizarTabelaClientes();
        } catch (error) {
            exibirAlertaGlobal(`Erro ao excluir: ${error.message}`, "error");
        }
    }
}

/**
 * Busca o cliente no cache e carrega no formulário para edição
 */
function carregarClienteParaEdicao(cpf) {
    const cliente = window.proprietariosCached.find(c => c.cpf === cpf);
    if (!cliente) return;

    window.editingCpf = cpf;

    // Preenche os campos do formulário (sem RG e Gênero, conforme novo Swagger)
    document.getElementById("nome").value = cliente.nome || "";
    document.getElementById("telefone").value = cliente.tel || "";
    document.getElementById("email").value = cliente.email || "";
    
    const cpfInput = document.getElementById("cpf");
    cpfInput.value = cliente.cpf || "";
    cpfInput.disabled = true; // Desabilita edição de CPF, pois é a chave de rota na API

    document.getElementById("cep").value = cliente.cep || "";
    document.getElementById("logradouro").value = cliente.logradouro || "";
    document.getElementById("numero").value = cliente.numero || "";
    document.getElementById("complemento").value = cliente.complemento || "";
    document.getElementById("bairro").value = cliente.bairro || "";
    document.getElementById("cidade").value = cliente.cidade || "";
    document.getElementById("estado").value = cliente.estado || "";

    // Altera interface visual para Modo Edição
    const cardTitle = document.querySelector(".card-title");
    if (cardTitle) {
        cardTitle.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            Editar Ficha de Proprietário
        `;
    }

    const submitBtn = document.querySelector("#form-cliente button[type='submit']");
    if (submitBtn) {
        submitBtn.innerText = "Atualizar Proprietário";
    }

    // Alterna para aba de cadastro
    switchTab("tab-cadastrar");
}

function limparFormulario() {
    const form = document.getElementById("form-cliente");
    if (form) {
        form.reset();
        
        document.querySelectorAll(".form-group").forEach(group => {
            group.classList.remove("error");
        });
        
        limparErroCep();
        toggleCamposEndereco(false);
        
        // Reabilita campo de CPF e limpa estado
        const cpfInput = document.getElementById("cpf");
        if (cpfInput) cpfInput.disabled = false;
        
        window.editingCpf = null;

        const cardTitle = document.querySelector(".card-title");
        if (cardTitle) {
            cardTitle.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                </svg>
                Ficha Cadastral do Proprietário
            `;
        }

        const submitBtn = document.querySelector("#form-cliente button[type='submit']");
        if (submitBtn) {
            submitBtn.innerText = "Salvar Cliente";
        }
    }
}

/**
 * Valida o formulário e envia POST (cadastro) ou PUT (edição) para a API backend
 */
async function salvarNovoCliente() {
    const form = document.getElementById("form-cliente");
    let formValido = true;

    // Campos obrigatórios alinhados com o novo Swagger (RG e Gênero removidos)
    const camposObrigatorios = ["nome", "telefone", "email", "cpf", "cep", "logradouro", "numero", "bairro", "cidade", "estado"];

    camposObrigatorios.forEach(id => {
        const campo = document.getElementById(id);
        const grupo = campo.parentElement;

        if (!campo.value.trim()) {
            grupo.classList.add("error");
            formValido = false;
        } else {
            grupo.classList.remove("error");
        }

        if (id === "email" && campo.value.trim()) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(campo.value.trim())) {
                grupo.classList.add("error");
                formValido = false;
            }
        }
    });

    if (!formValido) {
        exibirAlertaGlobal("Corrija os campos obrigatórios em vermelho.", "error");
        return;
    }

    // Coleta dados estruturando para o esquema Proprietario do Swagger
    const proprietarioData = {
        nome: document.getElementById("nome").value.trim(),
        tel: document.getElementById("telefone").value.trim(),
        cpf: document.getElementById("cpf").value.replace(/\D/g, ""), // Apenas números
        email: document.getElementById("email").value.trim(),
        logradouro: document.getElementById("logradouro").value.trim(),
        numero: document.getElementById("numero").value.trim(),
        cep: document.getElementById("cep").value.replace(/\D/g, ""),
        cidade: document.getElementById("cidade").value.trim(),
        estado: document.getElementById("estado").value.trim().toUpperCase(),
        complemento: document.getElementById("complemento").value.trim()
    };

    const submitBtn = document.querySelector("#form-cliente button[type='submit']");
    const originalBtnText = submitBtn.innerText;
    submitBtn.disabled = true;
    submitBtn.innerText = "Processando...";

    try {
        if (window.editingCpf) {
            // Edição: PUT
            await atualizarProprietario(window.editingCpf, proprietarioData);
            exibirAlertaGlobal("Proprietário atualizado com sucesso!", "success");
        } else {
            // Cadastro: POST
            await criarProprietario(proprietarioData);
            exibirAlertaGlobal("Proprietário cadastrado com sucesso!", "success");
        }

        limparFormulario();

        setTimeout(() => {
            switchTab("tab-listar");
        }, 1500);

    } catch (error) {
        exibirAlertaGlobal(`Erro ao salvar: ${error.message}`, "error");
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = originalBtnText;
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
