// The cards of one list. It sits inside Member 3's list column (BoardLists.jsx):
// a drop zone, the draggable cards, and the "Add a card" form.
import { Droppable } from "@hello-pangea/dnd";
import Card from "./Card.jsx";
import CardForm from "./CardForm.jsx";

export default function ListCards({ list, cards, hiddenCount, onOpen, actions }) {
    return (
        <div className="tc-scope">
            <Droppable droppableId={list._id} type="CARD">
                {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.droppableProps}
                        className={`tc-cards ${snapshot.isDraggingOver ? "is-over" : ""}`}>
                        {cards.map((card, index) => (
                            <Card key={card._id} card={card} index={index} onOpen={onOpen} actions={actions} />
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
            {hiddenCount > 0 && <p className="tc-hidden">{hiddenCount} hidden by filters</p>}
            <CardForm onAdd={(title) => actions.addCard(list._id, title)} />
        </div>
    );
}
