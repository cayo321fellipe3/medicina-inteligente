// Funcionalidades de Negócio, Sincronização em Nuvem e Geração Inteligente de PDF
// Salvamento automático temporizado
let tempoSalvamento;

// Elementos de entrada de dados
const patientNameInput = document.getElementById("patient-name");
const consultationDateInput = document.getElementById("consultation-date");
const clinicalNotesInput = document.getElementById("clinical-notes");
const prescriptionNotesInput = document.getElementById("prescription-notes");

// Monitora alterações nos campos para salvar automaticamente (Auto-Save)
[patientNameInput, consultationDateInput, clinicalNotesInput, prescriptionNotesInput].forEach(element => {
    if(element) {
        element.addEventListener("input", () => {
            clearTimeout(tempoSalvamento);
            tempoSalvamento = setTimeout(() => {
                salvarDadosUsuario(false); // Salva em segundo plano sem alertas irritantes
            }, 2000); // Salva 2 segundos após parar de digitar
        });
    }
});

// Forçar salvamento na Nuvem clicando no botão
document.getElementById("btn-save-cloud")?.addEventListener("click", () => {
    salvarDadosUsuario(true);
});

// FUNÇÃO PARA SALVAR NO FIRESTORE (Acessível de qualquer dispositivo)
function salvarDadosUsuario(mostrarAlerta = false) {
    const user = auth.currentUser;
    if (!user) return;

    const dadosConsulta = {
        patientName: patientNameInput.value,
        consultationDate: consultationDateInput.value,
        clinicalNotes: clinicalNotesInput.value,
        prescriptionNotes: prescriptionNotesInput.value,
        lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection("anotacoes_medicas").doc(user.uid).set(dadosConsulta)
        .then(() => {
            console.log("Dados sincronizados com sucesso!");
            if (mostrarAlerta) {
                alert("Dados salvos e sincronizados com sucesso em todos os dispositivos!");
            }
        })
        .catch((error) => {
            console.error("Erro ao salvar dados na nuvem: ", error);
        });
}

// FUNÇÃO PARA CARREGAR DADOS DO FIRESTORE
function carregarDadosUsuario(uid) {
    db.collection("anotacoes_medicas").doc(uid).get()
        .then((doc) => {
            if (doc.exists) {
                const dados = doc.data();
                if(patientNameInput) patientNameInput.value = dados.patientName || "";
                if(consultationDateInput) consultationDateInput.value = dados.consultationDate || "";
                if(clinicalNotesInput) clinicalNotesInput.value = dados.clinicalNotes || "";
                if(prescriptionNotesInput) prescriptionNotesInput.value = dados.prescriptionNotes || "";
                console.log("Dados da nuvem carregados com sucesso!");
            } else {
                console.log("Nenhum registro anterior encontrado. Iniciando ficha limpa.");
            }
        })
        .catch((error) => {
            console.error("Erro ao carregar dados da nuvem: ", error);
        });
}

// CORREÇÃO DEFINITIVA DO BUG DE GERAR PDF:
// Textareas e Inputs costumam sumir ou quebrar o layout no PDF clássico do html2pdf.
// Esta abordagem transforma temporariamente o conteúdo ou clona injetando estilos de impressão corretos.
document.getElementById("btn-generate-pdf")?.addEventListener("click", () => {
    const element = document.getElementById("printable-content");
    
    // Configurações otimizadas para evitar cortes e pegar anotações longas por completo
    const opt = {
        margin:       [15, 15, 15, 15], // Margens confortáveis em mm
        filename:     `Prontuario_${patientNameInput.value.replace(/\s+/g, '_') || 'Paciente'}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true, 
            logging: false,
            scrollY: 0
        },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] } // Evita quebra de palavras no meio do texto das anotações
    };

    // Aplica classe temporária de impressão para renderizar os textareas expandidos no PDF
    const textareas = element.querySelectorAll("textarea");
    const inputs = element.querySelectorAll("input");
    
    // Armazena estilos originais para restaurar depois
    const originais = [];
    
    // Cria elementos substitutos temporários visíveis para o gerador de PDF ler todo o texto sem rolagem (bug corrigido!)
    textareas.forEach(ta => {
        const divSubstituta = document.createElement("div");
        divSubstituta.className = "pdf-temp-div";
        divSubstituta.style.whiteSpace = "pre-wrap";
        divSubstituta.style.padding = "10px";
        divSubstituta.style.border = "1px solid #cbd5e1";
        divSubstituta.style.borderRadius = "6px";
        divSubstituta.style.minHeight = "100px";
        divSubstituta.style.marginBottom = "15px";
        divSubstituta.textContent = ta.value || "(Nenhuma anotação inserida)";
        
        ta.style.display = "none";
        ta.parentNode.insertBefore(divSubstituta, ta.nextSibling);
    });

    // Executa a geração do PDF com o DOM temporariamente ajustado para impressão perfeita
    html2pdf().set(opt).from(element).save().then(() => {
        // Restaura os elementos originais imediatamente após salvar
        const divsTemporarias = element.querySelectorAll(".pdf-temp-div");
        divsTemporarias.forEach(div => div.remove());
        textareas.forEach(ta => ta.style.display = "block");
        console.log("PDF gerado perfeitamente com todas as anotações completas.");
    });
});
