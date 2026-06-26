import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormField, ResourceInfo, } from '../../../core/models/list-item.model';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ShadowOnScrollDirective } from '@coreui/angular';
import { ToastrService } from 'ngx-toastr';
import { SharedService } from '../../../shared/services/shared.service';
import { MarkdownModule } from 'ngx-markdown';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { LoaderComponent } from '../../../shared/components/loader/loader.component';
import { ToolsService } from '../tools.service';
import { ModalComponent } from '../../../shared/components/model/model.component';
import { SHARED_IMPORTS } from '../../../shared/shared-imports';
import { ToolNetworkingViewComponent } from '../tools-networking/tool-networking-view.component';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationModalComponent } from '../../../shared/components/modal/confirmation-modal/confirmation-modal.component';
import { LayoutActionService } from '../../../shared/services/layout-action.service';
import { PermissionService } from '../../../shared/services/permission.service';
import { ToolMonitoringComponent } from '../tool-monitoring/tool-monitoring.component';
import { ToolMetricsComponent } from '../tool-metrics/tool-metrics.component';
import { DeployConfirmationComponent } from '../../../shared/components/deploy-confirmation/deploy-confirmation.component';
import { DeploymentsService } from '../../../shared/services/deployments.service';

@Component({
  selector: 'app-view-tool',
  standalone: true,
  imports: [ShadowOnScrollDirective, MarkdownModule, LoaderComponent, ModalComponent, 
    ToolNetworkingViewComponent, ToolMonitoringComponent, ToolMetricsComponent, SHARED_IMPORTS],
  templateUrl: './view-tool.component.html',
  styleUrl: './view-tool.component.scss',
  providers: [ToolsService]
})
export class ViewToolComponent implements OnInit, OnDestroy {
  @ViewChild('showToolsModel') public showToolsModel!: ModalComponent;
  form!: FormGroup;
  formStructure: FormField[] = [];
  submitted: boolean = false;
  env: string = '';
  toolDetails: any;
  toolName: string = '';
  private subscription: Subscription = new Subscription();
  selectedTool: boolean = true;
  selectedView: any;
  viewdata: any;
  toolViewName: any;
  hide: { [key: string]: boolean } = {};
  selectedResource: { [key: string]: ResourceInfo | undefined } = { key: { cpuVcpu: '', memoryGb: '', instanceHourRate: 0 } };
  resources: any[] = [];
  selectedTabIndex: number = 0;
  deploymentId: string = '';
  selectedSdkTab: 'curl' | 'python' | 'javascript' | 'go' | 'java' | 'php' = 'curl';
  selectedNetworkType: 'public' | 'private' = 'public';

  get hourlyInstanceRate(): number {
    const resource = Object.values(this.selectedResource).find(res => res?.instanceHourRate);
    return resource ? Number(resource.instanceHourRate) : 0;
  }

  get monthlyInstanceRate(): number {
    return this.hourlyInstanceRate * 730;
  }

  setSdkTab(tab: 'curl' | 'python' | 'javascript' | 'go' | 'java' | 'php'): void {
    this.selectedSdkTab = tab;
  }

  selectNetworkType(type: 'public' | 'private'): void {
    this.selectedNetworkType = type;
  }

  private get portsList(): any[] {
    const rawPorts = this.toolDetails?.data?.ports;
    if (Array.isArray(rawPorts)) return rawPorts;
    return rawPorts ? [rawPorts] : [];
  }

  private getPortValues(kind: 'publicPort' | 'privatePort'): Array<string | number> {
    return this.portsList
      .map((port: any) => port?.[kind])
      .filter((value: any) => value !== undefined && value !== null);
  }

  get publicPortValues(): Array<string | number> {
    return this.getPortValues('publicPort');
  }

  get privatePortValues(): Array<string | number> {
    return this.getPortValues('privatePort');
  }

  get toolPortsDisplay(): string {
    const pub = this.publicPortValues.join(', ');
    const priv = this.privatePortValues.join(', ');
    if (pub && priv) return `Priv: ${priv} / Pub: ${pub}`;
    if (priv) return `Priv: ${priv}`;
    if (pub) return `Pub: ${pub}`;
    return '-';
  }

  get publicPortsDisplay(): string {
    return this.publicPortValues.join(', ') || '-';
  }

  get privatePortsDisplay(): string {
    return this.privatePortValues.join(', ') || '-';
  }

  get toolHost(): string {
    let host = 'localhost';
    if (this.selectedNetworkType === 'public') {
      host = this.toolDetails?.data?.publicHost || 'localhost';
    } else {
      host = this.toolDetails?.data?.privateHost || this.toolDetails?.data?.name || 'localhost';
    }
    return host.replace(/^https?:\/\//, '');
  }

  get toolPort(): number {
    if (this.selectedNetworkType === 'public') {
      const publicPorts = this.publicPortValues || [];
      if (publicPorts.length > 0) return Number(publicPorts[0]);
    } else {
      const privatePorts = this.privatePortValues || [];
      if (privatePorts.length > 0) return Number(privatePorts[0]);
    }

    const chart = String(this.toolDetails?.data?.chart || '').toLowerCase();
    if (chart.includes('postgres')) return 5432;
    if (chart.includes('mysql')) return 3306;
    if (chart.includes('mongo')) return 27017;
    if (chart.includes('rabbit')) return 5672;
    if (chart.includes('minio')) return 9000;
    if (chart.includes('n8n')) return 5678;
    return 80;
  }

  copyValue(text?: string): void {
    if (!text) return;
    navigator.clipboard.writeText(text);
    this.toastr.success('Copied to clipboard');
  }

  get toolUser(): string {
    const vals = this.form ? this.form.getRawValue() : {};
    const keys = Object.keys(vals);
    const userKey = keys.find(k => k.toLowerCase().includes('user') || k.toLowerCase().includes('admin') && !k.toLowerCase().includes('pass'));
    if (userKey && vals[userKey]) return vals[userKey];

    const chart = String(this.toolDetails?.data?.chart || '').toLowerCase();
    if (chart.includes('postgres')) return 'postgres';
    if (chart.includes('mysql')) return 'root';
    if (chart.includes('mongo')) return 'root';
    if (chart.includes('minio')) return 'minioadmin';
    return 'admin';
  }

  get toolPassword(): string {
    const vals = this.form ? this.form.getRawValue() : {};
    const keys = Object.keys(vals);
    const passKey = keys.find(k => k.toLowerCase().includes('pass') || k.toLowerCase().includes('secret') || k.toLowerCase().includes('key'));
    if (passKey && vals[passKey]) return vals[passKey];
    return '<YOUR_PASSWORD>';
  }

  get toolDatabase(): string {
    const vals = this.form ? this.form.getRawValue() : {};
    const keys = Object.keys(vals);
    const dbKey = keys.find(k => k.toLowerCase() === 'database' || k.toLowerCase() === 'dbname' || k.toLowerCase() === 'db');
    if (dbKey && vals[dbKey]) return vals[dbKey];

    const chart = String(this.toolDetails?.data?.chart || '').toLowerCase();
    if (chart.includes('postgres')) return 'postgres';
    if (chart.includes('mysql')) return 'mysql';
    if (chart.includes('mongo')) return 'admin';
    return 'mydb';
  }

  get toolChart(): string {
    return String(this.toolDetails?.data?.chart || '').toLowerCase();
  }

  get integrationTitle(): string {
    const chart = this.toolChart;
    if (chart.includes('postgres')) return 'PostgreSQL Connection Guide';
    if (chart.includes('mysql')) return 'MySQL Connection Guide';
    if (chart.includes('mongo')) return 'MongoDB Connection Guide';
    if (chart.includes('minio')) return 'MinIO Connection Guide';
    if (chart.includes('rabbit')) return 'RabbitMQ Connection Guide';
    if (chart.includes('cloudbeaver')) return 'CloudBeaver Connection Guide';
    if (chart.includes('n8n')) return 'n8n Connection Guide';
    return 'Service Connection Guide';
  }

  get integrationSubtitle(): string {
    const chart = this.toolChart;
    if (chart.includes('postgres')) return 'Connect using any standard PostgreSQL client or library.';
    if (chart.includes('mysql')) return 'Connect using any standard MySQL client or library.';
    if (chart.includes('mongo')) return 'Connect using MongoDB URI connection string.';
    if (chart.includes('minio')) return 'Access S3-compatible object storage via API/SDK.';
    if (chart.includes('rabbit')) return 'Connect using AMQP protocol or management HTTP API.';
    return 'Access the running service endpoint.';
  }

  get curlSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `psql "postgresql://${user}:${pwd}@${host}:${port}/${db}"`;
    }
    if (chart.includes('mysql')) {
      return `mysql -h ${host} -P ${port} -u ${user} -p${pwd}`;
    }
    if (chart.includes('mongo')) {
      return `mongosh "mongodb://${user}:${pwd}@${host}:${port}/?authSource=admin"`;
    }
    if (chart.includes('minio')) {
      return `# Configure MinIO Client (mc)
mc alias set myminio https://${host} ${user} ${pwd}`;
    }
    if (chart.includes('rabbit')) {
      return `# Fetch management overview (HTTP)
curl -u ${user}:${pwd} https://${host}/api/overview`;
    }
    return `curl -X GET 'https://${host}'`;
  }

  get pythonSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `import psycopg

conn = psycopg.connect(
    host="${host}",
    port=${port},
    user="${user}",
    password="${pwd}",
    dbname="${db}"
)
with conn.cursor() as cur:
    cur.execute("SELECT 1")
    print(cur.fetchone())
conn.close()`;
    }
    if (chart.includes('mysql')) {
      return `import mysql.connector

conn = mysql.connector.connect(
    host="${host}",
    port=${port},
    user="${user}",
    password="${pwd}",
    database="${db}"
)
cursor = conn.cursor()
cursor.execute("SELECT 1")
print(cursor.fetchone())
conn.close()`;
    }
    if (chart.includes('mongo')) {
      return `from pymongo import MongoClient

client = MongoClient("mongodb://${user}:${pwd}@${host}:${port}/?authSource=admin")
db = client["${db}"]
print(client.server_info())
client.close()`;
    }
    if (chart.includes('minio')) {
      return `from minio import Minio

client = Minio(
    "${host}",
    access_key="${user}",
    secret_key="${pwd}",
    secure=True
)
buckets = client.list_buckets()
for bucket in buckets:
    print(bucket.name)`;
    }
    if (chart.includes('rabbit')) {
      return `import pika

parameters = pika.URLParameters("amqps://${user}:${pwd}@${host}:${port}/")
connection = pika.BlockingConnection(parameters)
channel = connection.channel()
print("Connected to RabbitMQ")
connection.close()`;
    }
    return `import requests

response = requests.get("https://${host}")
print(response.status_code)`;
  }

  get jsSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: '${host}',
  port: ${port},
  user: '${user}',
  password: '${pwd}',
  database: '${db}'
});
await client.connect();
const res = await client.query('SELECT 1');
console.log(res.rows[0]);
await client.end();`;
    }
    if (chart.includes('mysql')) {
      return `import mysql from 'mysql2/promise';

const connection = await mysql.createConnection({
  host: '${host}',
  port: ${port},
  user: '${user}',
  password: '${pwd}',
  database: '${db}'
});
const [rows] = await connection.query('SELECT 1');
console.log(rows);
await connection.end();`;
    }
    if (chart.includes('mongo')) {
      return `import { MongoClient } from 'mongodb';

const url = 'mongodb://${user}:${pwd}@${host}:${port}/?authSource=admin';
const client = new MongoClient(url);
await client.connect();
const db = client.db('${db}');
console.log("Connected to MongoDB");
await client.close();`;
    }
    if (chart.includes('minio')) {
      return `import * as Minio from 'minio';

const client = new Minio.Client({
  endPoint: '${host}',
  useSSL: true,
  accessKey: '${user}',
  secretKey: '${pwd}'
});
const buckets = await client.listBuckets();
console.log(buckets);`;
    }
    if (chart.includes('rabbit')) {
      return `import amqp from 'amqplib';

const conn = await amqp.connect('amqps://${user}:${pwd}@${host}:${port}/');
const ch = await conn.createChannel();
console.log("Connected to RabbitMQ");
await conn.close();`;
    }
    return `const response = await fetch("https://${host}");
console.log(response.status);`;
  }

  get goSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `package main

import (
  "database/sql"
  "fmt"
  _ "github.com/lib/pq"
)

func main() {
  dsn := "postgresql://${user}:${pwd}@${host}:${port}/${db}?sslmode=disable"
  db, err := sql.Open("postgres", dsn)
  if err != nil {
    panic(err)
  }
  defer db.Close()

  var val int
  err = db.QueryRow("SELECT 1").Scan(&val)
  if err != nil {
    panic(err)
  }
  fmt.Println(val)
}`;
    }
    if (chart.includes('mysql')) {
      return `package main

import (
  "database/sql"
  "fmt"
  _ "github.com/go-sql-driver/mysql"
)

func main() {
  dsn := "${user}:${pwd}@tcp(${host}:${port})/${db}"
  db, err := sql.Open("mysql", dsn)
  if err != nil {
    panic(err)
  }
  defer db.Close()

  var val int
  err = db.QueryRow("SELECT 1").Scan(&val)
  if err != nil {
    panic(err)
  }
  fmt.Println(val)
}`;
    }
    if (chart.includes('mongo')) {
      return `package main

import (
  "context"
  "fmt"
  "go.mongodb.org/mongo-driver/mongo"
  "go.mongodb.org/mongo-driver/mongo/options"
)

func main() {
  uri := "mongodb://${user}:${pwd}@${host}:${port}/?authSource=admin"
  client, err := mongo.Connect(context.TODO(), options.Client().ApplyURI(uri))
  if err != nil {
    panic(err)
  }
  defer client.Disconnect(context.TODO())
  fmt.Println("Connected to MongoDB")
}`;
    }
    if (chart.includes('minio')) {
      return `package main

import (
  "context"
  "fmt"
  "github.com/minio/minio-go/v7"
  "github.com/minio/minio-go/v7/pkg/credentials"
)

func main() {
  client, err := minio.New("${host}", &minio.Options{
    Creds:  credentials.NewStaticV4("${user}", "${pwd}", ""),
    Secure: true,
  })
  if err != nil {
    panic(err)
  }
  buckets, err := client.ListBuckets(context.Background())
  if err != nil {
    panic(err)
  }
  fmt.Println(buckets)
}`;
    }
    if (chart.includes('rabbit')) {
      return `package main

import (
  "fmt"
  amqp "github.com/rabbitmq/amqp091-go"
)

func main() {
  conn, err := amqp.Dial("amqps://${user}:${pwd}@${host}:${port}/")
  if err != nil {
    panic(err)
  }
  defer conn.Close()
  fmt.Println("Connected to RabbitMQ")
}`;
    }
    return `package main

import (
  "fmt"
  "net/http"
)

func main() {
  resp, err := http.Get("https://${host}")
  if err != nil {
    panic(err)
  }
  defer resp.Body.Close()
  fmt.Println(resp.Status)
}`;
  }

  get javaSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class Example {
  public static void main(String[] args) {
    String url = "jdbc:postgresql://${host}:${port}/${db}";
    try (Connection conn = DriverManager.getConnection(url, "${user}", "${pwd}");
         Statement stmt = conn.createStatement();
         ResultSet rs = stmt.executeQuery("SELECT 1")) {
      if (rs.next()) {
        System.out.println(rs.getInt(1));
      }
    } catch (Exception e) {
      e.printStackTrace();
    }
  }
}`;
    }
    if (chart.includes('mysql')) {
      return `import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;

public class Example {
  public static void main(String[] args) {
    String url = "jdbc:mysql://${host}:${port}/${db}";
    try (Connection conn = DriverManager.getConnection(url, "${user}", "${pwd}");
         Statement stmt = conn.createStatement();
         ResultSet rs = stmt.executeQuery("SELECT 1")) {
      if (rs.next()) {
        System.out.println(rs.getInt(1));
      }
    } catch (Exception e) {
      e.printStackTrace();
    }
  }
}`;
    }
    if (chart.includes('mongo')) {
      return `import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoDatabase;

public class Example {
  public static void main(String[] args) {
    String uri = "mongodb://${user}:${pwd}@${host}:${port}/?authSource=admin";
    try (MongoClient mongoClient = MongoClients.create(uri)) {
      MongoDatabase database = mongoClient.getDatabase("${db}");
      System.out.println("Connected to: " + database.getName());
    }
  }
}`;
    }
    if (chart.includes('minio')) {
      return `import io.minio.MinioClient;
import io.minio.messages.Bucket;
import java.util.List;

public class Example {
  public static void main(String[] args) {
    try {
      MinioClient client = MinioClient.builder()
        .endpoint("https://${host}")
        .credentials("${user}", "${pwd}")
        .build();
      List<Bucket> buckets = client.listBuckets();
      for (Bucket bucket : buckets) {
        System.out.println(bucket.name());
      }
    } catch (Exception e) {
      e.printStackTrace();
    }
  }
}`;
    }
    if (chart.includes('rabbit')) {
      return `import com.rabbitmq.client.ConnectionFactory;
import com.rabbitmq.client.Connection;

public class Example {
  public static void main(String[] args) throws Exception {
    ConnectionFactory factory = new ConnectionFactory();
    factory.setUri("amqps://${user}:${pwd}@${host}:${port}/");
    try (Connection conn = factory.newConnection()) {
      System.out.println("Connected to RabbitMQ");
    }
  }
}`;
    }
    return `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Example {
  public static void main(String[] args) throws Exception {
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest request = HttpRequest.newBuilder()
      .uri(URI.create("https://${host}"))
      .build();
    HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
    System.out.println(response.statusCode());
  }
}`;
  }

  get phpSnippet(): string {
    const chart = this.toolChart;
    const host = this.toolHost;
    const port = this.toolPort;
    const user = this.toolUser;
    const pwd = this.toolPassword;
    const db = this.toolDatabase;

    if (chart.includes('postgres')) {
      return `<?php
$host = '${host}';
$port = ${port};
$db = '${db}';
$user = '${user}';
$pwd = '${pwd}';

try {
    $dsn = "pgsql:host=$host;port=$port;dbname=$db;";
    $pdo = new PDO($dsn, $user, $pwd, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $stmt = $pdo->query("SELECT 1");
    var_dump($stmt->fetchColumn());
} catch (PDOException $e) {
    echo "Connection failed: " . $e->getMessage();
}`;
    }
    if (chart.includes('mysql')) {
      return `<?php
$host = '${host}';
$port = ${port};
$db = '${db}';
$user = '${user}';
$pwd = '${pwd}';

try {
    $dsn = "mysql:host=$host;port=$port;dbname=$db;";
    $pdo = new PDO($dsn, $user, $pwd, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $stmt = $pdo->query("SELECT 1");
    var_dump($stmt->fetchColumn());
} catch (PDOException $e) {
    echo "Connection failed: " . $e->getMessage();
}`;
    }
    if (chart.includes('mongo')) {
      return `<?php
$host = '${host}';
$port = ${port};
$user = '${user}';
$pwd = '${pwd}';

try {
    $manager = new MongoDB\\Driver\\Manager("mongodb://$user:$pwd@$host:$port/?authSource=admin");
    $command = new MongoDB\\Driver\\Command(['ping' => 1]);
    $cursor = $manager->executeCommand('db', $command);
    var_dump($cursor->toArray());
} catch (Exception $e) {
    echo "Connection failed: " . $e->getMessage();
}`;
    }
    if (chart.includes('minio')) {
      return `<?php
require 'vendor/autoload.php';
use Aws\\S3\\S3Client;

$client = new S3Client([
    'version' => 'latest',
    'region'  => 'us-east-1',
    'endpoint' => 'https://${host}',
    'use_path_style_endpoint' => true,
    'credentials' => [
        'key'    => '${user}',
        'secret' => '${pwd}',
    ],
]);
$buckets = $client->listBuckets();
var_dump($buckets);`;
    }
    if (chart.includes('rabbit')) {
      return `<?php
require_once __DIR__ . '/vendor/autoload.php';
use PhpAmqpLib\\Connection\\AMQPStreamConnection;

try {
    $connection = new AMQPStreamConnection('${host}', ${port}, '${user}', '${pwd}', '/', ['ssl_context' => stream_context_create()]);
    $channel = $connection->channel();
    echo "Connected to RabbitMQ\\n";
    $channel->close();
    $connection->close();
} catch (Exception $e) {
    echo "Connection failed: " . $e->getMessage();
}`;
    }
    return `<?php
$ch = curl_init("https://${host}");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
echo "HTTP Status: " . $http_code;
curl_close($ch);`;
  }

  get currentSnippet(): string {
    if (this.selectedSdkTab === 'python') return this.pythonSnippet;
    if (this.selectedSdkTab === 'javascript') return this.jsSnippet;
    if (this.selectedSdkTab === 'go') return this.goSnippet;
    if (this.selectedSdkTab === 'java') return this.javaSnippet;
    if (this.selectedSdkTab === 'php') return this.phpSnippet;
    return this.curlSnippet;
  }

  copyCurrentSnippet(): void {
    const code = this.currentSnippet;
    if (!code) return;
    navigator.clipboard.writeText(code);
    this.toastr.success('Code copied to clipboard');
  }

  private destroy$ = new Subject<void>();
  toolStatus: string = '';
  private statusPollInterval?: any;
  private statusSseSub: Subscription | null = null;
  private generateHostTimer?: any;

  get isToolStopped(): boolean {
    const status = String(this.toolDetails?.data?.status || this.toolStatus || '').toLowerCase();
    return status === 'stopped' || status === 'stop' || status === 'paused';
  }

  constructor(
    private http: ToolsService,
    private ac: ActivatedRoute,
    private route: Router,
    private fb: FormBuilder,
    private sharedService: SharedService,
    private modalService: NgbModal,
    private toastr: ToastrService,
    private layoutActionService: LayoutActionService,
    public permissionService: PermissionService,
    private deploymentsService: DeploymentsService,
  ) {
    this.form = this.fb.group({});
    const storedValue = localStorage.getItem('environment');
    if (storedValue) {
      this.env = JSON.parse(storedValue).id;
    }
    this.ac.queryParams.subscribe(params => {
      this.selectedView = params['selectedView'] ?? params['id'] ?? this.selectedView;
      this.toolName = this.selectedView || this.toolName;
      this.toolStatus = params['status'];
      this.deploymentId = params['id'] ?? this.deploymentId;
    });
    // Listen for fragment and auto-select Networking tab if needed
    this.ac.fragment?.subscribe(fragment => {
      if (fragment === 'network-section') {
        this.selectedTabIndex = 2;
      }
    });
  }
  ngOnInit(): void {
    this.ac.queryParams.subscribe(params => {
    this.selectedTabIndex = Number(params['tabIndex'] || 0);
  });
    this.subscription = this.sharedService.envValueChange$.subscribe(value => {
    this.route.navigate(['/tools']);

    });
    this.viewToolDetails();

    this.http.getInstanceTypes().subscribe((res: any) => {
      this.resources = res.data;
    });

    this.layoutActionService.actionClick$
      .pipe(takeUntil(this.destroy$))
      .subscribe((action) => {
        if (action === 'startStop') {
          this.toggleToolState();
          return;
        }
        if (action === 'edit') {
          this.editTool();
          return;
        }
        this.onLayoutButtonClick();
      });
  }

  onTabChange(index: number) {
  this.selectedTabIndex = index;

  this.route.navigate([], {
    relativeTo: this.ac,
    queryParams: { tabIndex: index },
    queryParamsHandling: 'merge',
    replaceUrl: true
  });
}


  createForm(fields: { [key: string]: FormField }): void {
    const group: { [key: string]: FormControl } = {};
    this.formStructure = [];
    for (const key in fields) {
      if (fields.hasOwnProperty(key)) {
        if (fields[key].ui) {
          const field = fields[key];
          const controlKey = field.key ?? key;

          if (field.type === 'password') {
            this.hide[field.key] = true;
          }

          const initialValue = field.value || field.default_value || '';
          const control = new FormControl({ value: initialValue, disabled: true });
          group[controlKey] = control;
          if (field.function === 'resource') {
            this.selectedResource[field.label] = this.resources.find(resource => resource.instanceType === initialValue) || { cpuVcpu: '', memoryGb: '', instanceHourRate: 0 };
          }
          this.formStructure.push(field);
        }
      }
    }
    this.form = new FormGroup(group);
    try {
      this.form.disable({ emitEvent: false });
    } catch (e) {
      Object.keys(this.form.controls).forEach(k => this.form.controls[k].disable());
    }
    Object.keys(this.form.controls).forEach(k => {
      try {
        this.form.controls[k].disable({ emitEvent: false });
      } catch (e) {
        this.form.controls[k].disable();
      }
    });
  }

  addNameField(schema: FormField): any {
    return {
      name: {
        key: 'name',
        type: 'text',
        label: 'Name',
        children: {},
        depends_on: null,
        default_value: '',
        value: this.toolDetails.name,
        ui: true
      },
      ...schema
    };
  }

  showToolsTable() {
    this.route.navigate(['/tools'])
  }

  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
    this.layoutActionService.clearExtraTitle();
    this.stopStatusPolling();
    if (this.generateHostTimer) {
      clearTimeout(this.generateHostTimer);
      this.generateHostTimer = undefined;
      this.sharedService.hide();
    }
    this.statusSseSub?.unsubscribe();
    this.statusSseSub = null;
  }

  private getToolStatus() {
    if (!this.deploymentId || this.statusSseSub) return;

    const envId = localStorage.getItem('environment');
    if (!envId) return;

    const envObj = JSON.parse(envId);
    const req = {
      "environmentId": envObj.id,
      "workloadIds": [this.deploymentId],
      "type": "tool"
    };

    this.statusSseSub = this.http.getDeploymentStatus(req).subscribe({
      next: (res: any) => {
        if (res && Array.isArray(res.data) && res.data.length > 0) {
          const statusItem = res.data.find((item: any) => item.deploymentId === this.deploymentId || item.id === this.deploymentId);
          if (statusItem && this.toolDetails) {
            const newStatus = statusItem.status || 'not available';
            if (this.toolDetails.data.status !== newStatus) {
              this.toolDetails.data.status = newStatus;
              this.layoutActionService.setExtraTitle(
                `${this.toolViewName} (${newStatus})`
              );
            }
          }
        }
      },
      error: (err: any) => {
        console.error('Error fetching tool status', err);
      }
    });
  }

  private startStatusPolling() {
    // SSE now handles continuous status updates
    this.getToolStatus();
  }

  private stopStatusPolling() {
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = undefined;
    }
    if (this.statusSseSub) {
      this.statusSseSub.unsubscribe();
      this.statusSseSub = null;
    }
  }

  showTools(): void {
    this.showToolsModel.open();
  }

  viewToolDetails() {
    this.http.getToolDetailsById(this.env, this.selectedView).subscribe((res: any) => {
      this.toolDetails = res;
      this.selectedNetworkType = this.toolDetails?.data?.publicHost ? 'public' : 'private';
      this.toolViewName = this.toolDetails.data.name;
      const status = this.toolDetails?.data?.status || this.toolStatus || 'not available';
      this.toolStatus = status;
      this.layoutActionService.setExtraTitle(`${this.toolViewName} (${status})`);
      this.viewdata = this.toolDetails.data.schema;
      this.submitted = false;
      this.getToolStatus();
      const modifiedSchema = this.addNameViewField(this.viewdata);
      this.createForm(modifiedSchema);
      this.startStatusPolling();
    });
  }

  addNameViewField(schema: FormField): any {
    return {
      name: {
        key: 'name',
        type: 'text',
        label: 'Name',
        children: {},
        depends_on: null,
        default_value: '',
        value: this.toolDetails.data.name,
        ui: true
      },
      ...schema
    };
  }

  toggleVisibility(key: string): void {
    this.hide[key] = !this.hide[key];
  }
  formatCurrency(value: any | undefined, fromCurrency?: string): string {
    if (value == null || isNaN(Number(value))) return '';
    const target = this.sharedService.getCurrency() || 'USD';
    const converted = this.sharedService.convertAmount(Number(value), fromCurrency, target);
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: target,
        minimumFractionDigits: 4
      }).format(converted);
    } catch (e) {
      return String(converted);
    }
  }
  onLayoutButtonClick() {
    const modalRef = this.modalService.open(ConfirmationModalComponent);
    modalRef.componentInstance.selectedItem = 'Tool';
    modalRef.componentInstance.message = 'Are you sure you want to proceed?';
    modalRef.componentInstance.requireConfirmation = true;
    modalRef.componentInstance.confirmationWord = this.toolViewName || this.toolName || this.selectedView;

    modalRef.result.then(result => {
      if (result) {
        this.http
          .deleteTools(this.env, this.selectedView)
          .subscribe((res: any) => {
            if (res.status.toLowerCase() === 'success') {
              this.toastr.success('Tool deleted successfully');
              this.route.navigate(['/tools']);
            }
          });
      }
    });
  }
  editTool() {
    if (this.isToolStopped) return;
    this.route.navigate(['/tools/edit-tool'], { queryParams: { selectedEdit: this.toolName, id: this.deploymentId } });
  }

  onGenerateHost() {
    if (this.isToolStopped) return;
    const { name, ...formValues } = this.form.getRawValue();
    const req = {
      name: name || this.toolViewName || this.toolName,
      chart: this.toolDetails.data.chart,
      version: this.toolDetails.data.version,
      repository: this.toolDetails.data.repository,
      values: formValues,
      environmentId: this.env,
      exposePublicly: true
    };

    this.http.updateTools(req).subscribe((res: any) => {
      if (res.status) {
        this.toastr.success('Host generated successfully!');
        setTimeout(() => {
          this.sharedService.show();
        }, 200);
        this.generateHostTimer = setTimeout(() => {
          this.generateHostTimer = undefined;
          this.viewToolDetails();
        }, 5000);
      }
    });
  }

  toggleToolState(): void {
    const isStart = this.isToolStopped;
    const label = isStart ? 'Start' : 'Stop';
    const modalRef = this.modalService.open(DeployConfirmationComponent);
    modalRef.componentInstance.message = `Are you sure you want to ${label} this Tool?`;

    modalRef.result.then(result => {
      if (!result) return;

      const projectId = JSON.parse(localStorage.getItem('project') || '{}')?.id;
      const req = {
        environmentId: this.env,
        name: this.toolViewName || this.toolName,
        action: isStart ? 'resume' as const : 'pause' as const,
        projectId
      };

      this.deploymentsService.pauseResumeTool(req).subscribe((res: any) => {
        if (String(res?.status || '').toLowerCase() === 'success' || res?.success) {
          this.toastr.success(`Tool ${isStart ? 'started' : 'stopped'} successfully`);
        } else {
          this.toastr.error(res?.message || `Unable to ${label.toLowerCase()} tool`);
        }
      });
    });
  }

  getMonthlyRate(fieldKey: string): number {
    const rate = Number(this.selectedResource[fieldKey]?.instanceHourRate ?? 0);
    return rate * 730;
  }
}
