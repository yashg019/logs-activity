import os
import time
from django.conf import settings
from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser, FormParser
from django.contrib.postgres.search import SearchVector, SearchQuery
from .models import Event
from .serializers import EventSerializer
from .tasks import ingest_tgz_file
from celery.result import AsyncResult

from rest_framework.decorators import api_view

os.makedirs(settings.MEDIA_ROOT, exist_ok=True)



class FileUploadView(APIView):
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        file_obj = request.FILES.get("file")
        if not file_obj:
            return Response({"error": "No file provided"}, status=400)

        # Ensure the media folder exists
        os.makedirs(settings.MEDIA_ROOT, exist_ok=True)

        # Save uploaded file to MEDIA_ROOT
        file_path = os.path.join(settings.MEDIA_ROOT, file_obj.name)
        with open(file_path, "wb+") as f:
            for chunk in file_obj.chunks():
                f.write(chunk)

        #  Only one Celery task call, with correct arguments
        task = ingest_tgz_file.delay(file_path, file_obj.name)

        return Response({
            "message": f"File '{file_obj.name}' uploaded successfully. Ingestion started.",
            "task_id": task.id
        })


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class SearchEventView(APIView):
    def get(self, request):
        start = time.time()
        events = Event.objects.all()
        filters = Q()

        #  Dynamically filter by any field present in Event
        allowed_fields = [
            "serialno", "version", "account_id", "instance_id",
            "srcaddr", "dstaddr", "srcport", "dstport", "protocol",
            "packets", "bytes", "starttime", "endtime", "action",
            "log_status", "filename"
        ]

        for field in allowed_fields:
            value = request.GET.get(field)
            if value:
                # handle numeric vs string
                if field in ["serialno", "version", "srcport", "dstport", "protocol",
                             "packets", "bytes", "starttime", "endtime"]:
                    try:
                        filters &= Q(**{f"{field}": int(value)})
                    except ValueError:
                        pass
                else:
                    filters &= Q(**{f"{field}__icontains": value})

        # Full-text query (optional search bar)
        query = request.GET.get("q", "").strip()
        if query:
            search_query = SearchQuery(query)
            events = events.annotate(
                search=SearchVector("account_id", "instance_id", "srcaddr", "dstaddr",
                                    "action", "log_status", "filename")
            ).filter(Q(search=search_query) & filters)
        else:
            events = events.filter(filters)

        events = events.order_by("id")

        # Pagination
        paginator = StandardResultsSetPagination()
        paginated_events = paginator.paginate_queryset(events, request)
        serializer = EventSerializer(paginated_events, many=True)

        duration = round(time.time() - start, 4)
        response = paginator.get_paginated_response(serializer.data)
        response.data["search_time"] = f"{duration}s"
        return response




@api_view(['GET'])
def task_status(request, task_id):
    result = AsyncResult(task_id)
    return Response({"status": result.status})
