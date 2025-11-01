from django.db import models
from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField

class Event(models.Model):
    serialno = models.IntegerField()
    version = models.IntegerField()
    account_id = models.CharField(max_length=50)
    instance_id = models.CharField(max_length=50)
    srcaddr = models.CharField(max_length=50)
    dstaddr = models.CharField(max_length=50)
    srcport = models.IntegerField()
    dstport = models.IntegerField()
    protocol = models.IntegerField()
    packets = models.IntegerField()
    bytes = models.BigIntegerField()
    starttime = models.BigIntegerField(db_index=True)
    endtime = models.BigIntegerField(db_index=True)
    action = models.CharField(max_length=20)
    log_status = models.CharField(max_length=20)
    filename = models.CharField(max_length=100)

    # ✅ For full-text search
    search_vector = SearchVectorField(null=True)

    def __str__(self):
        return f"{self.srcaddr} → {self.dstaddr} ({self.action})"

    class Meta:
        indexes = [
            models.Index(fields=["srcaddr", "dstaddr", "account_id"]),  # B-tree index
            models.Index(fields=["starttime", "endtime"]),              # B-tree for range queries
            GinIndex(fields=["search_vector"]),                         # Full-text index
        ]







