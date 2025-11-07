import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import '../public/css/main.css';
import Swal from 'sweetalert2';

document.addEventListener('DOMContentLoaded', () => {
    const mainInput = document.getElementById('main-input');
    const calculateBtn = document.getElementById('calculateBtn');
    const stepsResultEl = document.getElementById('steps-result');
    const finalResultEl = document.getElementById('final-result');

    let steps = [];
    let tempCounter = 1;

    calculateBtn.addEventListener('click', () => {
        steps = [];
        tempCounter = 1;
        stepsResultEl.textContent = '';
        finalResultEl.textContent = '';

        const fullInput = mainInput.value;
        const lines = fullInput.split('\n').filter(line => line.trim() !== '');

        if (lines.length === 0) {
            finalResultEl.textContent = "Error: Por favor, introduce una expresión.";
            return;
        }

        const expression = lines[0] || '';
        const scopeString = lines.slice(1).join('\n');

        if (!expression) {
            finalResultEl.textContent = "Error: Por favor, introduce una expresión.";
            return;
        }

        try {
            const node = math.parse(expression);

            let finalVarName = '';
            let resultExpression = '';

            if (node.isAssignmentNode) {
                finalVarName = node.name;
                resultExpression = generateSteps(node.value);
                addStep('=', resultExpression, '', finalVarName);
            } else {
                finalVarName = 'Resultado';
                resultExpression = generateSteps(node);
                addStep('=', resultExpression, '', finalVarName);
            }

            stepsResultEl.textContent = formatStepsAsTable(steps);

            let symbolicResultText = '';

            if (node.isAssignmentNode && node.value.isSymbolNode) {
                symbolicResultText = `Asignación: ${finalVarName} = ${resultExpression}`;
            } else {
                symbolicResultText = `Resultado simbólico: ${finalVarName} = ${resultExpression}`;
            }
            const scope = parseScope(scopeString);
            let finalValue = null;
            let numericErrorText = '';

            try {

                finalValue = math.evaluate(expression, scope);

                if (node.isAssignmentNode && node.value.isSymbolNode) {
                    symbolicResultText = `Asignación: ${finalVarName} = ${resultExpression} (Valor = ${finalValue})`;
                } else {
                    symbolicResultText = `Resultado simbólico: ${finalVarName} = ${resultExpression} (Valor = ${finalValue})`;
                }

            } catch (e) {
                numericErrorText = `\n(No se pudo calcular numéricamente, faltan valores para las variables)`;
            }

            if (finalValue !== null) {
                finalResultEl.textContent = symbolicResultText;
            } else if (scopeString.trim() === '') {
                finalResultEl.textContent = symbolicResultText;
            } else {
                finalResultEl.textContent = symbolicResultText + numericErrorText;
            }

        } catch (e) {
            finalResultEl.textContent = `Error: ${e.message}`;
        }
    });

    function generateSteps(node) {
        if (node.isOperatorNode) {
            const op1 = generateSteps(node.args[0]);
            let op2 = '';
            if (node.args.length > 1) {
                op2 = generateSteps(node.args[1]);
            }
            const tempVar = `t${tempCounter++}`;
            addStep(node.op, op1, op2, tempVar);
            return tempVar;
        } else if (node.isSymbolNode) {
            return node.name;
        } else if (node.isConstantNode) {
            return node.value;
        } else if (node.isParenthesisNode) {
            return generateSteps(node.content);
        }
        throw new Error(`Tipo de nodo no soportado: ${node.type}`);
    }


    function addStep(op, op1, op2, res) {
        steps.push({
            id: steps.length + 1,
            operator: op,
            operand1: op1,
            operand2: op2,
            result: res
        });
    }

    function formatStepsAsTable(stepsArray) {
        let table = "ID | Operador | Operando 1 | Operando 2 | Resultado\n";
        table += "---------------------------------------------------------\n";

        stepsArray.forEach(step => {
            const id = String(step.id).padEnd(3);
            const op = String(step.operator).padEnd(9);
            const op1 = String(step.operand1).padEnd(11);
            const op2 = String(step.operand2).padEnd(11);
            table += `${id}| ${op}| ${op1}| ${op2}| ${step.result}\n`;
        });
        return table;
    }

    function parseScope(scopeString) {
        const scope = {};
        const lines = scopeString.split('\n');
        lines.forEach(line => {
            if (line.includes('=')) {
                const parts = line.split('=').map(s => s.trim());
                if (parts[0] && parts[1]) {
                    if (math[parts[0]]) {
                        console.warn(`Advertencia: El nombre de variable "${parts[0]}" oculta una función de math.js`);
                    }
                    scope[parts[0]] = math.evaluate(parts[1], scope);
                }
            }
        });
        return scope;
    }
});