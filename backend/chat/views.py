from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from gigs.models import Gig
from .models import Conversation, Message


def my_conversations(user):
    return Conversation.objects.filter(Q(client=user) | Q(freelancer=user))


def one_conversation(user, pk):
    # Someone else's chat answers 404, same as orders.
    return get_object_or_404(my_conversations(user), pk=pk)


def conversation_json(conv, me):
    other = conv.freelancer if conv.client_id == me.id else conv.client
    last = conv.messages.last()
    return {
        'id': conv.id,
        'other_user': other.username,
        'other_type': other.user_type,
        'gig_id': conv.gig_id,
        'gig_title': conv.gig.title if conv.gig else '',
        'last_message': last.text if last else '',
        'last_at': (last.created_at if last else conv.created_at),
        'unread': conv.messages.filter(is_read=False).exclude(sender=me).count(),
    }


def message_json(msg, me):
    return {'id': msg.id, 'text': msg.text, 'mine': msg.sender_id == me.id,
            'sender': msg.sender.username, 'created_at': msg.created_at}


class ConversationListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        convs = my_conversations(request.user).select_related('client', 'freelancer', 'gig')
        return Response([conversation_json(c, request.user) for c in convs])

    def post(self, request):  # a client starts (or reopens) a chat from a gig
        if request.user.user_type != 'client':
            return Response({'detail': 'Only clients can start a chat.'}, status=status.HTTP_403_FORBIDDEN)
        gig = get_object_or_404(Gig, pk=request.data.get('gig'))
        conv, created = Conversation.objects.get_or_create(
            client=request.user, freelancer=gig.freelancer, defaults={'gig': gig})
        return Response(conversation_json(conv, request.user),
                        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class MessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        conv = one_conversation(request.user, pk)
        conv.messages.filter(is_read=False).exclude(sender=request.user).update(is_read=True)
        msgs = conv.messages.select_related('sender')
        return Response({'conversation': conversation_json(conv, request.user),
                         'messages': [message_json(m, request.user) for m in msgs]})

    def post(self, request, pk):
        conv = one_conversation(request.user, pk)
        text = str(request.data.get('text', '')).strip()
        if not text:
            return Response({'text': ['Write a message first.']}, status=status.HTTP_400_BAD_REQUEST)
        if len(text) > 2000:
            return Response({'text': ['Keep it under 2000 characters.']}, status=status.HTTP_400_BAD_REQUEST)
        msg = Message.objects.create(conversation=conv, sender=request.user, text=text)
        conv.save()  # bumps updated_at so this chat moves to the top of the list
        return Response(message_json(msg, request.user), status=status.HTTP_201_CREATED)


class UnreadCountView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        n = Message.objects.filter(conversation__in=my_conversations(request.user), is_read=False) \
            .exclude(sender=request.user).count()
        return Response({'unread': n})