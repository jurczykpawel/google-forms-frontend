// Inicjalizacja aplikacji
document.addEventListener('DOMContentLoaded', function() {
    initForm();
});

// Funkcja inicjalizująca formularz
function initForm() {
    // Ustaw tytuł i opis z konfiguracji
    document.getElementById('formTitle').textContent = formConfig.title;
    document.getElementById('formDescription').textContent = formConfig.description;

    // Wygeneruj pola formularza
    generateFormFields();

    // Dodaj obsługę wysyłania formularza
    document.getElementById('customForm').addEventListener('submit', handleFormSubmit);
}

// Funkcja generująca pola formularza na podstawie konfiguracji
function generateFormFields() {
    const container = document.getElementById('formFields');
    container.innerHTML = '';

    formConfig.fields.forEach(field => {
        const fieldElement = createFormField(field);
        container.appendChild(fieldElement);
    });
}

// Funkcja tworząca pojedyncze pole formularza
function createFormField(field) {
    const fieldDiv = document.createElement('div');
    fieldDiv.className = `form-field ${field.required ? 'required' : ''}`;

    const label = document.createElement('label');
    label.textContent = field.label;
    label.setAttribute('for', field.name);
    fieldDiv.appendChild(label);

    let inputElement;

    switch(field.type) {
        case 'textarea':
            inputElement = document.createElement('textarea');
            inputElement.id = field.name;
            inputElement.name = field.name;
            inputElement.placeholder = field.placeholder || '';
            inputElement.required = field.required;
            break;

        case 'select':
            inputElement = document.createElement('select');
            inputElement.id = field.name;
            inputElement.name = field.name;
            inputElement.required = field.required;

            field.options.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.value;
                optionElement.textContent = option.label;
                inputElement.appendChild(optionElement);
            });
            break;

        case 'radio':
            const radioGroup = document.createElement('div');
            radioGroup.className = 'radio-group';

            field.options.forEach((option, index) => {
                const radioDiv = document.createElement('div');
                radioDiv.className = 'radio-option';

                const radioInput = document.createElement('input');
                radioInput.type = 'radio';
                radioInput.id = `${field.name}_${index}`;
                radioInput.name = field.name;
                radioInput.value = option.value;
                radioInput.required = field.required && index === 0;

                const radioLabel = document.createElement('label');
                radioLabel.setAttribute('for', `${field.name}_${index}`);
                radioLabel.textContent = option.label;

                radioDiv.appendChild(radioInput);
                radioDiv.appendChild(radioLabel);
                radioGroup.appendChild(radioDiv);
            });

            fieldDiv.appendChild(radioGroup);
            return fieldDiv;

        case 'linear-scale':
            const scaleContainer = document.createElement('div');
            scaleContainer.className = 'linear-scale';

            const scaleOptions = document.createElement('div');
            scaleOptions.className = 'scale-options';

            const min = field.min ?? 1;
            const max = field.max ?? 5;

            for (let i = min; i <= max; i++) {
                const scaleDiv = document.createElement('div');
                scaleDiv.className = 'scale-option';

                const scaleInput = document.createElement('input');
                scaleInput.type = 'radio';
                scaleInput.id = `${field.name}_${i}`;
                scaleInput.name = field.name;
                scaleInput.value = i;
                scaleInput.required = field.required && i === min;

                const scaleLabel = document.createElement('label');
                scaleLabel.setAttribute('for', `${field.name}_${i}`);
                scaleLabel.textContent = i;

                scaleDiv.appendChild(scaleInput);
                scaleDiv.appendChild(scaleLabel);
                scaleOptions.appendChild(scaleDiv);
            }

            scaleContainer.appendChild(scaleOptions);

            // Dodaj etykiety jeśli są zdefiniowane
            if (field.minLabel || field.maxLabel) {
                const scaleLabels = document.createElement('div');
                scaleLabels.className = 'scale-labels';
                const minSpan = document.createElement('span');
                minSpan.textContent = field.minLabel || '';
                const maxSpan = document.createElement('span');
                maxSpan.textContent = field.maxLabel || '';
                scaleLabels.appendChild(minSpan);
                scaleLabels.appendChild(maxSpan);
                scaleContainer.appendChild(scaleLabels);
            }

            fieldDiv.appendChild(scaleContainer);
            return fieldDiv;

        case 'checkbox':
            const checkboxGroup = document.createElement('div');
            checkboxGroup.className = 'checkbox-group';

            field.options.forEach((option, index) => {
                const checkboxDiv = document.createElement('div');
                checkboxDiv.className = 'checkbox-option';

                const checkboxInput = document.createElement('input');
                checkboxInput.type = 'checkbox';
                checkboxInput.id = `${field.name}_${index}`;
                checkboxInput.name = `${field.name}`;
                checkboxInput.value = option.value;

                const checkboxLabel = document.createElement('label');
                checkboxLabel.setAttribute('for', `${field.name}_${index}`);
                checkboxLabel.textContent = option.label;

                checkboxDiv.appendChild(checkboxInput);
                checkboxDiv.appendChild(checkboxLabel);
                checkboxGroup.appendChild(checkboxDiv);
            });

            checkboxGroup.addEventListener('change', () => {
                const inputs = Array.from(checkboxGroup.querySelectorAll(`[name="${CSS.escape(field.name)}"]`));
                if (!inputs.some(input => input.checked)) return;
                document.getElementById(`${field.name}_error`)?.remove();
                inputs.forEach(input => ['aria-invalid', 'aria-describedby'].forEach(attr => input.removeAttribute(attr)));
            });

            fieldDiv.appendChild(checkboxGroup);
            return fieldDiv;

        default:
            inputElement = document.createElement('input');
            inputElement.type = field.type;
            inputElement.id = field.name;
            inputElement.name = field.name;
            inputElement.placeholder = field.placeholder || '';
            inputElement.required = field.required;
    }

    if (inputElement) {
        fieldDiv.appendChild(inputElement);
    }

    return fieldDiv;
}

// Odpowiedzi w takim kształcie, w jakim wysyła je strona Google Forms
function collectAnswers(form) {
    const data = new URLSearchParams();
    formConfig.fields.forEach(field => {
        const inputs = form.querySelectorAll(`[name="${CSS.escape(field.name)}"]`);
        if (['checkbox', 'radio', 'linear-scale'].includes(field.type)) {
            inputs.forEach(input => {
                if (input.checked) data.append(field.name, input.value);
            });
            data.append(`${field.name}_sentinel`, '');
            return;
        }
        const value = inputs[0]?.value ?? '';
        if (field.type === 'date') {
            // Pustej daty Google nie wysyła wcale, miesiąc i dzień idą bez zera z przodu
            if (!value) return;
            const [year, month, day] = value.split('-');
            data.append(`${field.name}_year`, year);
            data.append(`${field.name}_month`, Number(month));
            data.append(`${field.name}_day`, Number(day));
        } else if (field.type === 'time') {
            const [hour = '', minute = ''] = value.split(':');
            data.append(`${field.name}_hour`, hour);
            data.append(`${field.name}_minute`, minute);
        } else {
            data.append(field.name, value.replace(/\r?\n/g, '\r\n'));
        }
    });
    // Bez listy sekcji Google po cichu pomija odpowiedzi z drugiej i kolejnych
    if (formConfig.sections > 1) data.append('pageHistory', Array.from({ length: formConfig.sections }, (_, i) => i).join(','));
    return data;
}

// Przeglądarka nie potrafi wymagać "przynajmniej jednego" checkboxa, więc sprawdzamy to sami
function checkRequiredCheckboxes(form) {
    const missing = formConfig.fields
        .filter(field => field.type === 'checkbox' && field.required)
        .map(field => ({ id: `${field.name}_error`, inputs: Array.from(form.querySelectorAll(`[name="${CSS.escape(field.name)}"]`)) }))
        .filter(({ inputs }) => inputs.length && !inputs.some(input => input.checked));
    missing.forEach(({ id, inputs }) => {
        if (document.getElementById(id)) return;
        const message = document.createElement('p');
        Object.assign(message, { id, className: 'field-error', textContent: 'Zaznacz przynajmniej jedną odpowiedź.' });
        message.setAttribute('role', 'alert');
        inputs[0].closest('.form-field').appendChild(message);
        inputs.forEach(input => {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', id);
        });
    });
    missing[0]?.inputs[0].focus();
    return missing.length === 0;
}

// Funkcja obsługująca wysyłanie formularza
async function handleFormSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const submitBtn = document.getElementById('submitBtn');

    if (!checkRequiredCheckboxes(form)) return;

    // Pokaż loader
    submitBtn.classList.add('loading');

    try {
        const formData = collectAnswers(form);

        // Validate target URL - must be Google Forms
        try {
            const targetUrl = new URL(formConfig.googleFormUrl);
            if (targetUrl.hostname !== 'docs.google.com' || !targetUrl.pathname.includes('/formResponse')) {
                throw new Error('Invalid Google Forms URL');
            }
        } catch(e) {
            showError();
            return;
        }

        // Wyślij dane do Google Forms
        const response = await fetch(formConfig.googleFormUrl, {
            method: 'POST',
            mode: 'no-cors',
            body: formData
        });

        // Google Forms zawsze zwraca opaque response w trybie no-cors
        // Zakładamy sukces jeśli nie było błędu
        showSuccess();
    } catch (error) {
        console.error('Błąd wysyłania formularza:', error);
        showError();
    } finally {
        submitBtn.classList.remove('loading');
    }
}

// Funkcja pokazująca komunikat sukcesu
function showSuccess() {
    const form = document.getElementById('customForm');
    const successMessage = document.getElementById('successMessage');

    form.style.display = 'none';
    document.querySelector('.form-header').style.display = 'none';
    successMessage.classList.add('show');

    // Zaktualizuj komunikaty z konfiguracji
    successMessage.querySelector('h2').textContent = formConfig.messages.success.title;
    successMessage.querySelector('p').textContent = formConfig.messages.success.description;
}

// Funkcja pokazująca komunikat błędu
function showError() {
    const form = document.getElementById('customForm');
    const errorMessage = document.getElementById('errorMessage');

    form.style.display = 'none';
    document.querySelector('.form-header').style.display = 'none';
    errorMessage.classList.add('show');

    // Zaktualizuj komunikaty z konfiguracji
    errorMessage.querySelector('h2').textContent = formConfig.messages.error.title;
    errorMessage.querySelector('p').textContent = formConfig.messages.error.description;
}
