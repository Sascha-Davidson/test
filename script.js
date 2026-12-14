const STORAGE_KEY = 'formValue';
const PREVIOUS_PAGE = './index.html';

const input = document.getElementById('valueInput');
const dialog = document.getElementById('backWarning');

// Laad eerder opgeslagen waarde
let savedValue = localStorage.getItem(STORAGE_KEY) ?? '';
input.value = savedValue;

// Wordt true zodra er een extra history-entry is geplaatst
// die de terug-knop van de browser "opvangt".
let guardActive = false;
// Waar gaan we heen als de gebruiker bevestigt? 'history' (browser terug) of 'link' (eigen knop)
let pendingNavigation = null;

const hasChanges = () => input.value !== savedValue;

function armGuard() {
    if (guardActive) return;
    // Extra entry: de eerste "terug" landt hier weer op dezelfde pagina
    // en triggert popstate in plaats van echt weg te gaan.
    history.pushState({ backGuard: true }, '');
    guardActive = true;
}

// Pas een guard plaatsen na echte gebruikersinvoer
// (browsers negeren pushState zonder gebruikersinteractie bij de terug-knop).
input.addEventListener('input', () => {
    if (hasChanges()) armGuard();
});

// Browser terug-knop
window.addEventListener('popstate', () => {
    if (!guardActive) return;
    guardActive = false; // de guard-entry is nu "verbruikt"

    if (hasChanges()) {
        pendingNavigation = 'history';
        dialog.showModal();
    } else {
        // Geen wijzigingen (meer): gewoon doorgaan met terug
        history.back();
    }
});

// Eigen "Terug"-knop op de pagina
document.getElementById('backButton').addEventListener('click', () => {
    if (hasChanges()) {
        pendingNavigation = 'link';
        dialog.showModal();
    } else {
        leave();
    }
});

function leave() {
    window.removeEventListener('beforeunload', onBeforeUnload);

    if (pendingNavigation === 'history') {
        // De guard-entry is al verbruikt: nog één stap terug = vorige pagina
        history.back();
    } else {
        location.href = PREVIOUS_PAGE;
    }
}

// Annuleren: modal sluiten en blijven
document.getElementById('cancelLeave').addEventListener('click', () => {
    dialog.close();
});

// Verlaten zonder opslaan
document.getElementById('leaveWithoutSaving').addEventListener('click', () => {
    input.value = savedValue;
    dialog.close('leave');
    leave();
});

// Verlaten en opslaan
document.getElementById('leaveAndSave').addEventListener('click', () => {
    save();
    dialog.close('leave');
    leave();
});

// Modal gesloten (ook via Escape) zonder te vertrekken = annuleren:
// guard opnieuw plaatsen zodat de volgende "terug" weer wordt opgevangen.
dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'leave') {
        pendingNavigation = null;
        if (hasChanges()) armGuard();
    }
    dialog.returnValue = '';
});

function save() {
    savedValue = input.value;
    localStorage.setItem(STORAGE_KEY, savedValue);
}

// Tab sluiten / herladen / URL intypen: browser toont zijn eigen (niet aanpasbare) melding
function onBeforeUnload(e) {
    if (hasChanges()) {
        e.preventDefault();
        e.returnValue = '';
    }
}
window.addEventListener('beforeunload', onBeforeUnload);
