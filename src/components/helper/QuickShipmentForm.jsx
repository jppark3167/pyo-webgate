import { useState } from "react";
import { QuickLabel } from "./QuickBoard";
import { btn, inputStyle } from "./styles";

const grid = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 205px), 1fr))",
    gap: 12,
    marginBottom: 12,
};
const actions = { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" };

function parseBulkProducts(text) {
    const lines = text.split(/\r\n|\n|\r/).map(line => line.trim().replace(/\\$/, "").trim()).filter(Boolean);
    const isQuantity = line => /^-?\d+(?:\.\d+)?$/.test(line);
    let quantityStart = lines.length;
    while (quantityStart > 0 && isQuantity(lines[quantityStart - 1])) quantityStart--;

    // 숫자로만 된 모델 목록도 기존처럼 품목으로 추가할 수 있다.
    if (quantityStart === 0 || quantityStart === lines.length) {
        return { products: lines.map(name => ({ name })) };
    }

    const names = lines.slice(0, quantityStart);
    const quantities = lines.slice(quantityStart).map(Number);
    if (names.length !== quantities.length) {
        return { error: `모델명 ${names.length}개와 수량 ${quantities.length}개의 개수가 다릅니다.` };
    }
    if (quantities.some(quantity => !Number.isSafeInteger(quantity) || quantity < 1)) {
        return { error: "수량은 1 이상의 정수로 입력하세요. 8.00처럼 표시된 정수도 붙여넣을 수 있습니다." };
    }
    return { products: names.map((name, i) => ({ name, quantity: String(quantities[i]) })) };
}

function Field({ label, value, onChange, type = "text" }) {
    return (
        <label style={{ display: "grid", gap: 5, fontSize: "0.85rem", color: "#334155" }}>
            {label}
            <input type={type} value={value ?? ""} onChange={event => onChange(event.target.value)}
                min={type === "number" ? 1 : undefined} step={type === "number" ? 1 : undefined}
                style={{ ...inputStyle, width: "100%", padding: "9px 10px" }} />
        </label>
    );
}

function Shipment({ row, index, onChange, onRemove }) {
    const [modelText, setModelText] = useState("");
    const products = row.products ?? [{ id: 1 }];
    const contacts = row.contacts ?? [{ id: 1 }];
    const updateContact = (id, change) => {
        onChange({ contacts: contacts.map(contact => contact.id === id ? { ...contact, ...change } : contact) });
    };
    const { products: bulkProducts = [], error: bulkError } = parseBulkProducts(modelText);
    function addModels() {
        if (bulkProducts.length === 0) return;
        const filledProducts = products.filter(product => product.name?.trim() || product.quantity);
        const lastId = Math.max(...products.map(product => product.id));
        onChange({
            products: [...filledProducts, ...bulkProducts.map((product, i) => ({ ...product, id: lastId + i + 1 }))],
        });
        setModelText("");
    }
    const updateProduct = (id, change) => {
        onChange({ products: products.map(product => product.id === id ? { ...product, ...change } : product) });
    };
    const recipient = {
        address: row.address?.trim(),
        contacts: contacts.map(contact => ({ ...contact, name: contact.name?.trim(), phone: contact.phone?.trim() })),
        boxCount: Number(row.boxCount),
        products: products.filter(product => product.name?.trim()),
    };
    const validBoxCount = !row.boxCount || (Number.isSafeInteger(recipient.boxCount) && recipient.boxCount > 0);
    const ready = recipient.address && validBoxCount && recipient.contacts.every(contact => contact.name && contact.phone);

    return (
        <section aria-label={`발송 ${index + 1}`} style={{
            background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16, marginBottom: 12,
        }}>
            <div style={{ ...actions, justifyContent: "space-between", marginBottom: 12 }}>
                <strong>발송 {index + 1}</strong>
                {onRemove && <button type="button" style={btn("#fef2f2", "#991b1b")} onClick={onRemove}>발송 건 삭제</button>}
            </div>
            <div style={grid}>
                <Field label="주소" value={row.address} onChange={address => onChange({ address })} />
                <Field label="박스 수량 (선택)" type="number" value={row.boxCount} onChange={boxCount => onChange({ boxCount })} />
            </div>
            <div style={{ marginBottom: 14 }}>
                {contacts.map((contact, contactIndex) => (
                    <div key={contact.id} role="group" aria-label={`담당자 ${contactIndex + 1}`}
                        style={{ ...grid, gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto", alignItems: "end" }}>
                        <Field label="담당자" value={contact.name} onChange={name => updateContact(contact.id, { name })} />
                        <Field label="연락처" type="tel" value={contact.phone} onChange={phone => updateContact(contact.id, { phone })} />
                        {contacts.length > 1 && (
                            <button type="button" aria-label={`담당자 ${contactIndex + 1} 삭제`} style={btn("#fef2f2", "#991b1b")}
                                onClick={() => onChange({ contacts: contacts.filter(item => item.id !== contact.id) })}>삭제</button>
                        )}
                    </div>
                ))}
                <button type="button" style={btn("#e2e8f0", "#1e293b")}
                    onClick={() => onChange({ contacts: [...contacts, { id: Math.max(...contacts.map(contact => contact.id)) + 1 }] })}>
                    + 담당자 추가
                </button>
            </div>
            <div style={{ marginBottom: 12 }}>
                <label style={{ display: "grid", gap: 5, fontSize: "0.85rem", color: "#334155" }}>
                    모델명·수량 일괄 입력
                    <textarea rows={3} value={modelText} onChange={event => setModelText(event.target.value)}
                        placeholder="모델명을 한 줄에 하나씩 붙여넣고, 그 아래에 수량을 같은 순서로 붙여넣으세요."
                        style={{ ...inputStyle, width: "100%", padding: "9px 10px", resize: "vertical" }} />
                </label>
                {bulkError && <p role="status" style={{ margin: "6px 0 0", color: "#991b1b", fontSize: "0.85rem" }}>{bulkError}</p>}
                <button type="button" disabled={bulkProducts.length === 0} onClick={addModels}
                    style={{ ...btn("#e2e8f0", "#1e293b"), marginTop: 6, opacity: bulkProducts.length ? 1 : 0.55 }}>
                    {bulkProducts.length ? `${bulkProducts.length}개 모델 추가` : "모델 일괄 추가"}
                </button>
            </div>
            {products.map((product, productIndex) => (
                <div key={product.id} role="group" aria-label={`품목 ${productIndex + 1}`} style={{
                    display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(64px, 96px) auto",
                    alignItems: "end", gap: 8, marginBottom: 8,
                }}>
                    <Field label="품목명" value={product.name} onChange={name => updateProduct(product.id, { name })} />
                    <Field label="수량" type="number" value={product.quantity} onChange={quantity => updateProduct(product.id, { quantity })} />
                    {products.length > 1 && (
                        <button type="button" aria-label={`품목 ${productIndex + 1} 삭제`} style={btn("#fef2f2", "#991b1b")}
                            onClick={() => onChange({ products: products.filter(item => item.id !== product.id) })}>삭제</button>
                    )}
                </div>
            ))}
            <button type="button" style={btn("#e2e8f0", "#1e293b")}
                onClick={() => onChange({ products: [...products, { id: Math.max(...products.map(product => product.id)) + 1 }] })}>
                + 품목 추가
            </button>
            <div style={{ marginTop: 14 }}>
                {ready ? (
                    <QuickLabel recipient={recipient} />
                ) : (
                    <p style={{ margin: 0, color: "#475569", fontSize: "0.85rem" }}>
                        {validBoxCount
                            ? "주소와 각 담당자의 이름, 연락처를 입력하면 인쇄할 수 있습니다."
                            : "박스 수량은 비워 두거나 1 이상의 정수로 입력하세요."}
                    </p>
                )}
            </div>
        </section>
    );
}

export function QuickShipmentForm({ rows, setRows }) {
    return (
        <div style={{ maxWidth: 1000 }}>
            <h2 style={{ margin: "0 0 6px", fontSize: "1.15rem", color: "#1e293b" }}>퀵 발송 라벨</h2>
            <p style={{ margin: "0 0 16px", color: "#475569", fontSize: "0.85rem" }}>
                발송 정보를 직접 입력하고 각 건의 라벨을 미리 본 뒤 인쇄하세요.
            </p>
            {rows.map((row, index) => (
                <Shipment key={row.id} row={row} index={index}
                    onChange={change => setRows(current => current.map(item => item.id === row.id ? { ...item, ...change } : item))}
                    onRemove={rows.length > 1 ? () => setRows(current => current.filter(item => item.id !== row.id)) : undefined} />
            ))}
            <button type="button" style={btn("#e2e8f0", "#1e293b")}
                onClick={() => setRows(current => [...current, { id: Math.max(...current.map(row => row.id)) + 1 }])}>
                발송 건 추가
            </button>
        </div>
    );
}
