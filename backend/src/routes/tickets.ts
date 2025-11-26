import { Router, Request, Response } from 'express';
import { supabase } from '../config/supabase.js';
import { authMiddleware, requireRole } from '../middleware/auth.js';

const router = Router();

// Get tickets for an event
router.get('/event/:eventId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;

    const { data: tickets, error } = await supabase
      .from('tickets')
      .select('*')
      .eq('event_id', eventId)
      .order('price', { ascending: true });

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    // Calculate availability
    const ticketsWithAvailability = tickets.map(ticket => ({
      ...ticket,
      available: ticket.quantity - ticket.sold,
      is_sold_out: ticket.sold >= ticket.quantity,
    }));

    res.json({ tickets: ticketsWithAvailability });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ error: 'Failed to fetch tickets' });
  }
});

// Create ticket type (organizer only)
router.post('/', authMiddleware, requireRole('organizer', 'admin'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { event_id, type, name, price, quantity, description, benefits } = req.body;

    // Verify ownership
    const { data: event } = await supabase
      .from('events')
      .select('organizer_id')
      .eq('id', event_id)
      .single();

    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (event.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to create tickets for this event' });
      return;
    }

    const { data: ticket, error } = await supabase
      .from('tickets')
      .insert({
        event_id,
        type: type || 'general',
        name,
        price,
        quantity,
        sold: 0,
        description,
        benefits,
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.status(201).json({ ticket });
  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({ error: 'Failed to create ticket' });
  }
});

// Update ticket
router.patch('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Get ticket with event info
    const { data: ticket } = await supabase
      .from('tickets')
      .select('*, events(organizer_id)')
      .eq('id', id)
      .single();

    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    if (ticket.events.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to update this ticket' });
      return;
    }

    const { data: updatedTicket, error } = await supabase
      .from('tickets')
      .update(req.body)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ ticket: updatedTicket });
  } catch (error) {
    console.error('Update ticket error:', error);
    res.status(500).json({ error: 'Failed to update ticket' });
  }
});

// Delete ticket
router.delete('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Get ticket with event info
    const { data: ticket } = await supabase
      .from('tickets')
      .select('*, events(organizer_id)')
      .eq('id', id)
      .single();

    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    if (ticket.events.organizer_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Not authorized to delete this ticket' });
      return;
    }

    // Check if there are bookings
    const { count } = await supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .eq('ticket_id', id)
      .eq('status', 'confirmed');

    if (count && count > 0) {
      res.status(400).json({ error: 'Cannot delete ticket with active bookings' });
      return;
    }

    const { error } = await supabase
      .from('tickets')
      .delete()
      .eq('id', id);

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({ message: 'Ticket deleted successfully' });
  } catch (error) {
    console.error('Delete ticket error:', error);
    res.status(500).json({ error: 'Failed to delete ticket' });
  }
});

export default router;
