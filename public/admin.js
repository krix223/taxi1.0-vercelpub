(function(){
  const calEl = document.getElementById('calendar');
  const fromEl = document.getElementById('fromDate');
  const toEl = document.getElementById('toDate');
  const quickEl = document.getElementById('quickRange');
  const tokenEl = document.getElementById('adminToken');
  const saveTokenBtn = document.getElementById('saveToken');

  // New toolbar controls
  const statusFilterEl = document.getElementById('statusFilter');
  const driverFilterEl = document.getElementById('driverFilter');
  const unassignedOnlyEl = document.getElementById('unassignedOnly');
  const refreshBtn = document.getElementById('refreshBtn');
  const refreshPastBtn = document.getElementById('refreshPastBtn');
  const exportBtn = document.getElementById('exportBtn');
  const exportPastBtn = document.getElementById('exportPastBtn');
  const startHourEl = document.getElementById('startHour');
  const endHourEl = document.getElementById('endHour');
  const slotHeightEl = document.getElementById('slotHeight');
  const toastsEl = document.getElementById('toasts');

  // Tabs & advanced filters panel
  const tabCalendarBtn = document.getElementById('tabCalendar');
  const tabDriverRidesBtn = document.getElementById('tabDriverRides');
  const tabPastRidesBtn = document.getElementById('tabPastRides');
  const tabHotelsBtn = document.getElementById('tabHotels');
  const tabSettingsBtn = document.getElementById('tabSettings');
  const tabDriversBtn = document.getElementById('tabDrivers');
  const panelCalendar = document.getElementById('panelCalendar');
  const panelDriverRides = document.getElementById('panelDriverRides');
  const panelPastRides = document.getElementById('panelPastRides');
  const panelHotels = document.getElementById('panelHotels');
  const panelSettings = document.getElementById('panelSettings');
  const panelDrivers = document.getElementById('panelDrivers');
  
  // Driver Rides tab controls
  const driverRidesFromDate = document.getElementById('driverRidesFromDate');
  const driverRidesToDate = document.getElementById('driverRidesToDate');
  const driverRidesDriverSelect = document.getElementById('driverRidesDriverSelect');
  const driverRidesStatusFilter = document.getElementById('driverRidesStatusFilter');
  const driverRidesRefreshBtn = document.getElementById('driverRidesRefreshBtn');
  const driverRidesExportBtn = document.getElementById('driverRidesExportBtn');
  const driverRidesPrintBtn = document.getElementById('driverRidesPrintBtn');
  const driverRidesList = document.getElementById('driverRidesList');
  const driverRidesTotalEl = document.getElementById('driverRidesTotal');
  const driverRidesCompletedEl = document.getElementById('driverRidesCompleted');
  const driverRidesPendingEl = document.getElementById('driverRidesPending');
  const driverRidesRevenueEl = document.getElementById('driverRidesRevenue');
  const advToggleBtn = document.getElementById('advToggleBtn');
  const advancedPanel = document.getElementById('advancedPanel');

  // Settings controls
  const defaultPriceLabelEl = document.getElementById('defaultPriceLabel');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const settingsMsgEl = document.getElementById('settingsMsg');
  // Telegram bot token is now in env, removed from UI
  const telegramChatIdEl = document.getElementById('telegramChatId');
  const saveTelegramSettingsBtn = document.getElementById('saveTelegramSettingsBtn');
  const telegramSettingsMsgEl = document.getElementById('telegramSettingsMsg');
  const maxPerSlotEl = document.getElementById('maxPerSlot');
  const maxPer3HoursEl = document.getElementById('maxPer3Hours');
  const saveCapacitySettingsBtn = document.getElementById('saveCapacitySettingsBtn');
  const capacitySettingsMsgEl = document.getElementById('capacitySettingsMsg');

  // Drivers panel controls
  const newDriverNameEl = document.getElementById('newDriverName');
  const newDriverPhoneEl = document.getElementById('newDriverPhone');
  const newDriverPlateEl = document.getElementById('newDriverPlate');
  const newDriverCarEl = document.getElementById('newDriverCar');
  const addDriverBtn = document.getElementById('addDriverBtn');
  const driversMsgEl = document.getElementById('driversMsg');
  const driversListEl = document.getElementById('driversList');

  const modal = document.getElementById('bookingModal');
  const bkWhen = document.getElementById('bkWhen');
  const bkRoute = document.getElementById('bkRoute');
  const bkPassenger = document.getElementById('bkPassenger');
  const bkNotes = document.getElementById('bkNotes');
  const driverSelect = document.getElementById('driverSelect');
  const saveAssignBtn = document.getElementById('saveAssign');
  const markCompletedBtn = document.getElementById('markCompleted');
  const confirmBtn = document.getElementById('confirmBooking');
  const resWrap = document.getElementById('bkResWrap');
  const resNoEl = document.getElementById('bkResNo');
  const copyResBtn = document.getElementById('copyResNo');
  const cancelBookingBtn = document.getElementById('cancelBooking');
  const whatsappContactBtn = document.getElementById('whatsappContactBtn');

  // Hotels section controls
  const hotelSlugEl = document.getElementById('hotelSlug');
  const hotelNameEl = document.getElementById('hotelName');
  const hotelPriceEl = document.getElementById('hotelPrice');
  const hotelActiveEl = document.getElementById('hotelActive');
  const createHotelBtn = document.getElementById('createHotelBtn');
  const hotelMsgEl = document.getElementById('hotelMsg');
  const hotelsListEl = document.getElementById('hotelsList');

  const langSelect = document.getElementById('langSelect');
  let currentLang = localStorage.getItem('ADMIN_LANG') || 'sq';
  
  const translations = {
    en: {
      tabs: {
        calendar: '📅 Calendar',
        driverRides: '📊 Driver Rides',
        pastRides: '📋 Past Rides',
        hotels: '🏨 Hotels',
        settings: '⚙️ Settings',
        drivers: '👤 Drivers',
        superAdmin: '🔐 SUPERADMIN'
      },
      calendar: {
        today: 'Today',
        previousMonth: 'Previous month',
        nextMonth: 'Next month',
        publicSite: '← Public site',
        allStatuses: 'All statuses',
        booked: 'Booked',
        confirmed: 'Confirmed',
        completed: 'Completed',
        cancelled: 'Cancelled',
        allDrivers: 'All drivers',
        unassigned: 'Unassigned',
        unassignedOnly: 'Unassigned only',
        refresh: 'Refresh',
        exportCSV: 'Export CSV',
        clickForDetails: 'Click booking for details',
        legend: {
          needsDriver: 'Needs Driver',
          needsConfirm: 'Needs Confirm',
          ready: 'Ready',
          done: 'Done',
          cancelled: 'Cancelled'
        },
        summary: {
          total: 'Total',
          revenue: 'Revenue',
          confirmed: 'Confirmed',
          assigned: 'Assigned',
          unassigned: 'Unassigned',
          unconfirmed: 'Unconfirmed'
        }
      },
      pastRides: {
        title: 'Completed Rides (Last 30 Days)',
        refresh: 'Refresh',
        exportCSV: 'Export CSV',
        totalRides: 'Total Rides',
        revenue: 'Revenue (EUR)',
        noRides: 'No completed rides in the last 30 days.',
        loading: 'Loading completed rides…',
        failed: 'Failed to load completed rides'
      },
      driverRides: {
        title: 'Rides by Driver',
        dateFrom: 'Date from',
        dateTo: 'to',
        allDrivers: 'All Drivers',
        allStatus: 'All Status',
        booked: 'Booked',
        completed: 'Completed',
        cancelled: 'Cancelled',
        refresh: 'Refresh',
        exportCSV: 'Export CSV',
        print: 'Print',
        publicSite: '← Public site',
        totalRides: 'Total Rides',
        completed: 'Completed',
        pending: 'Pending',
        revenue: 'Revenue (EUR)',
        noRides: 'No rides found for selected criteria.',
        loading: 'Loading rides…',
        driver: 'Driver',
        route: 'Route',
        passenger: 'Passenger',
        status: 'Status',
        price: 'Price'
      },
      settings: {
        title: 'Settings',
        price: {
          title: 'Price Settings',
          description: 'Configure the price that appears on the public website and booking forms.',
          defaultPriceLabel: 'Default Price Label',
          placeholder: 'e.g., 2000 ALL / 20 EUR',
          hint: 'This price will be shown on the main page and all hotel landing pages.',
          save: 'Save Changes',
          saved: 'Settings saved',
          failed: 'Failed to save settings'
        },
        telegram: {
          title: 'Telegram Notifications',
          description: 'Configure Telegram chat ID to receive notifications for new bookings, confirmations, and cancellations. Bot token is configured in environment variables.',
          chatId: 'Telegram Chat ID',
          placeholder: 'e.g., 123456789',
          hint: 'Your chat ID. Send a message to your bot, then visit:',
          note: 'Bot token is configured in the .env file (TELEGRAM_BOT_TOKEN) and cannot be changed from the UI.',
          save: 'Save Telegram Settings'
        },
        capacity: {
          title: 'Booking Capacity Limits',
          description: 'Set maximum number of reservations allowed per time slot and per 3-hour window.',
          maxPerSlot: 'Max Reservations Per Time Slot',
          maxPerSlotHint: 'Maximum number of bookings allowed at the same time (e.g., max 5 at 13:00). Default: 8',
          maxPer3Hours: 'Max Reservations Per 3-Hour Window',
          maxPer3HoursHint: 'Maximum bookings allowed in any 3-hour time span. Leave empty or set to 0 to disable this limit.',
          save: 'Save Capacity Settings'
        },
        banner: {
          title: 'Site Banner Image',
          description: 'Upload a banner image for the main homepage. Recommended size: 1920x640px or similar wide format. Supported formats: JPEG, PNG, WebP.',
          upload: 'Upload Banner Image',
          hint: 'Select an image file to upload. Maximum file size: 5MB.',
          current: 'Current banner:',
          none: 'None',
          viewCurrent: 'View current banner',
          save: 'Upload Banner'
        }
      },
      drivers: {
        title: 'Drivers',
        name: 'Name',
        namePlaceholder: 'Driver name',
        phone: 'Phone',
        phonePlaceholder: 'e.g., +3556xxxxxxx',
        carPlate: 'Car plate',
        carPlatePlaceholder: 'e.g., AB 123 CD',
        car: 'Car',
        carPlaceholder: 'e.g., VW Passat (black)',
        add: 'Add driver',
        edit: 'Edit',
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        confirmDelete: 'Delete this driver?',
        active: 'Active',
        inactive: 'Inactive'
      },
      hotels: {
        title: 'Hotels',
        slug: 'Slug',
        slugPlaceholder: 'e.g., x16 or plaza-tirana',
        displayName: 'Display name',
        displayNamePlaceholder: 'e.g., Hotel Plaza Tirana',
        priceLabel: 'Price label (optional)',
        pricePlaceholder: 'e.g., 1600 ALL / 16 EUR',
        active: 'Active',
        inactive: 'Inactive',
        add: 'Add hotel',
        edit: 'Edit',
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        confirmDelete: 'Delete this hotel?',
        status: 'Status'
      },
      superAdmin: {
        title: '🔐 Super Admin',
        description: 'Configure security monitoring and health alerts via Telegram.',
        password: {
          title: 'Super Admin Password',
          description: 'Set a password to protect access to the Super Admin section. This password is separate from your regular admin password.',
          password: 'Super Admin Password',
          passwordPlaceholder: 'Enter new password',
          hint: 'Set a strong password to protect the Super Admin section. Leave empty to keep current password.',
          confirm: 'Confirm Password',
          confirmPlaceholder: 'Confirm new password',
          save: 'Save Password'
        },
        bot: {
          title: 'Security Monitoring Bot',
          description: 'Configure a Telegram chat ID to receive alerts about site health and failed login attempts. Bot token is configured in environment variables.',
          chatId: 'Telegram Chat ID',
          placeholder: 'e.g., 123456789',
          hint: 'Your chat ID where you want to receive alerts. Send a message to your bot, then visit:',
          note: 'Bot token is configured in the .env file (SUPERADMIN_BOT_TOKEN) and cannot be changed from the UI.',
          save: 'Save Super Admin Settings',
          test: 'Test Bot'
        },
        health: {
          title: 'System Health',
          description: 'Current system status and monitoring information.',
          status: 'Status:',
          checking: 'Checking...',
          uptime: 'Uptime:',
          lastCheck: 'Last Health Check:',
          failedLogins: 'Failed Login Attempts (24h):',
          refresh: 'Refresh Health Status'
        },
        clearDb: {
          title: '⚠️ Clear All Database',
          description: 'This will permanently delete ALL data from the database including bookings, drivers, hotels, and settings. This action requires 2FA verification via Telegram.',
          verificationCode: 'Verification Code',
          codePlaceholder: 'Enter 6-digit code from Telegram',
          codeHint: 'Check your Telegram for the verification code. Code expires in 5 minutes.',
          request: 'Request Database Clear',
          verify: 'Clear Database'
        },
        modal: {
          title: '🔐 Super Admin Access',
          requesting: 'Requesting verification code...',
          codeLabel: 'Verification Code',
          codePlaceholder: 'Enter 6-digit code',
          codeHint: 'Check your Super Admin Telegram for the verification code.',
          requestCode: 'Request Code',
          verify: 'Verify'
        }
      },
      login: {
        username: 'Username',
        password: 'Password',
        submit: 'Login',
        sending: 'Sending code...',
        verifying: 'Verifying...',
        verify: 'Verify',
        usernamePlaceholder: 'Enter username',
        passwordPlaceholder: 'Enter password',
        codePlaceholder: 'Enter 6-digit code',
        error: {
          empty: 'Please enter both username and password',
          invalidCode: 'Please enter a valid 6-digit code',
          invalid: 'Invalid credentials',
          verifyFailed: 'Invalid verification code',
          failed: 'Login failed. Please try again.',
          verificationFailed: 'Verification failed. Please try again.'
        },
        success: {
          codeSent: 'Verification code sent to your Telegram'
        }
      },
      admin: {
        title: 'Admin Panel',
        subtitle: 'Manage bookings, drivers, hotels, and settings'
      },
      modal: {
        booking: {
          when: 'When',
          route: 'Route',
          pickup: 'Pickup',
          dropoff: 'Dropoff',
          name: 'Name',
          phone: 'Phone',
          passenger: 'Passenger',
          notes: 'Notes',
          driver: 'Driver',
          assignDriver: 'Assign driver',
          unassigned: 'Unassigned',
          reservation: 'Reservation',
          save: 'Save',
          confirm: 'Confirm',
          markCompleted: 'Mark Completed',
          cancel: 'Cancel Booking',
          copy: 'Copy',
          contactWhatsApp: 'Contact via WhatsApp',
          close: 'Close'
        }
      },
      actions: {
        save: 'Save',
        cancel: 'Cancel',
        edit: 'Edit',
        delete: 'Delete',
        confirm: 'Confirm',
        refresh: 'Refresh'
      },
      messages: {
        saved: 'Saved successfully',
        deleted: 'Deleted successfully',
        error: 'An error occurred',
        loading: 'Loading...',
        noData: 'No data available'
      }
    },
    sq: {
      tabs: {
        calendar: '📅 Kalendari',
        driverRides: '📊 Udhëtimet e Shoferëve',
        pastRides: '📋 Udhëtimet e Kaluara',
        hotels: '🏨 Hotelet',
        settings: '⚙️ Cilësimet',
        drivers: '👤 Shoferët',
        superAdmin: '🔐 SUPERADMIN'
      },
      calendar: {
        today: 'Sot',
        previousMonth: 'Muaji i kaluar',
        nextMonth: 'Muaji tjetër',
        publicSite: '← Faqja publike',
        allStatuses: 'Të gjitha statuset',
        booked: 'Rezervuar',
        confirmed: 'Konfirmuar',
        completed: 'Përfunduar',
        cancelled: 'Anuluar',
        allDrivers: 'Të gjithë shoferët',
        unassigned: 'Pa caktuar',
        unassignedOnly: 'Vetëm të pacaktuara',
        refresh: 'Rifresko',
        exportCSV: 'Eksporto CSV',
        clickForDetails: 'Kliko për detaje',
        legend: {
          needsDriver: 'Ka nevojë për Shofer',
          needsConfirm: 'Ka nevojë për Konfirmim',
          ready: 'Gati',
          done: 'Përfunduar',
          cancelled: 'Anuluar'
        },
        summary: {
          total: 'Total',
          revenue: 'Të ardhura',
          confirmed: 'Konfirmuar',
          assigned: 'Caktuar',
          unassigned: 'Pa caktuar',
          unconfirmed: 'Pa konfirmuar'
        }
      },
      pastRides: {
        title: 'Udhëtimet e Përfunduara (30 Ditët e Fundit)',
        refresh: 'Rifresko',
        exportCSV: 'Eksporto CSV',
        totalRides: 'Total Udhëtime',
        revenue: 'Të ardhura (EUR)',
        noRides: 'Nuk ka udhëtime të përfunduara në 30 ditët e fundit.',
        loading: 'Duke ngarkuar udhëtimet...',
        failed: 'Dështoi ngarkimi i udhëtimeve'
      },
      driverRides: {
        title: 'Udhëtimet sipas Shoferit',
        dateFrom: 'Data nga',
        dateTo: 'deri',
        allDrivers: 'Të gjithë Shoferët',
        allStatus: 'Të gjitha Statuset',
        booked: 'Rezervuar',
        completed: 'Përfunduar',
        cancelled: 'Anuluar',
        refresh: 'Rifresko',
        exportCSV: 'Eksporto CSV',
        print: 'Printo',
        publicSite: '← Faqja publike',
        totalRides: 'Total Udhëtime',
        completed: 'Përfunduar',
        pending: 'Në pritje',
        revenue: 'Të ardhura (EUR)',
        noRides: 'Nuk u gjetën udhëtime për kriteret e zgjedhura.',
        loading: 'Duke ngarkuar udhëtimet...',
        driver: 'Shoferi',
        route: 'Rruga',
        passenger: 'Pasagjeri',
        status: 'Statusi',
        price: 'Çmimi'
      },
      settings: {
        title: 'Cilësimet',
        price: {
          title: 'Cilësimet e Çmimeve',
          description: 'Konfiguro çmimin që shfaqet në faqen publike dhe formularët e rezervimit.',
          defaultPriceLabel: 'Etiketa e Çmimit Parazgjedhur',
          placeholder: 'p.sh., 2000 ALL / 20 EUR',
          hint: 'Ky çmim do të shfaqet në faqen kryesore dhe të gjitha faqet e hoteleve.',
          save: 'Ruaj Ndryshimet',
          saved: 'Cilësimet u ruajtën',
          failed: 'Dështoi ruajtja e cilësimeve'
        },
        telegram: {
          title: 'Njoftimet përmes Telegram',
          description: 'Konfiguro ID-në e bisedës në Telegram për të marrë njoftime për rezervime të reja, konfirmime dhe anulime. Tokeni i botit është konfiguruar në variablat e mjedisit.',
          chatId: 'ID e Bisedës në Telegram',
          placeholder: 'p.sh., 123456789',
          hint: 'ID-ja juaj e bisedës. Dërgoni një mesazh te boti juaj, pastaj vizitoni:',
          note: 'Tokeni i botit është konfiguruar në skedarin .env (TELEGRAM_BOT_TOKEN) dhe nuk mund të ndryshohet nga UI.',
          save: 'Ruaj Cilësimet e Telegram'
        },
        capacity: {
          title: 'Kufizimet e Kapacitetit të Rezervimeve',
          description: 'Vendos numrin maksimal të rezervimeve të lejuara për çdo slot kohor dhe për çdo dritare 3-orëshe.',
          maxPerSlot: 'Maksimumi i Rezervimeve për Slot Kohor',
          maxPerSlotHint: 'Numri maksimal i rezervimeve të lejuara në të njëjtën kohë (p.sh., maks 5 në 13:00). Parazgjedhur: 8',
          maxPer3Hours: 'Maksimumi i Rezervimeve për Dritare 3-Orëshe',
          maxPer3HoursHint: 'Maksimumi i rezervimeve të lejuara në çdo periudhë 3-orëshe. Lëre bosh ose vendos 0 për të çaktivizuar këtë kufizim.',
          save: 'Ruaj Cilësimet e Kapacitetit'
        },
        banner: {
          title: 'Imazhi i Bannerit të Faqes',
          description: 'Ngarko një imazh banner për faqen kryesore. Madhësia e rekomanduar: 1920x640px ose format i ngjashëm i gjerë. Formatet e mbështetura: JPEG, PNG, WebP.',
          upload: 'Ngarko Imazh Banneri',
          hint: 'Zgjidh një skedar imazh për të ngarkuar. Madhësia maksimale: 5MB.',
          current: 'Banneri aktual:',
          none: 'Asnjë',
          viewCurrent: 'Shiko bannerin aktual',
          save: 'Ngarko Banner'
        }
      },
      drivers: {
        title: 'Shoferët',
        name: 'Emri',
        namePlaceholder: 'Emri i shoferit',
        phone: 'Telefoni',
        phonePlaceholder: 'p.sh., +3556xxxxxxx',
        carPlate: 'Targat',
        carPlatePlaceholder: 'p.sh., AB 123 CD',
        car: 'Makina',
        carPlaceholder: 'p.sh., VW Passat (e zezë)',
        add: 'Shto shofer',
        edit: 'Ndrysho',
        save: 'Ruaj',
        cancel: 'Anulo',
        delete: 'Fshi',
        confirmDelete: 'Fshi këtë shofer?',
        active: 'Aktiv',
        inactive: 'Jo aktiv'
      },
      hotels: {
        title: 'Hotelet',
        slug: 'Slug',
        slugPlaceholder: 'p.sh., x16 ose plaza-tirana',
        displayName: 'Emri i shfaqur',
        displayNamePlaceholder: 'p.sh., Hotel Plaza Tirana',
        priceLabel: 'Etiketa e çmimit (opsionale)',
        pricePlaceholder: 'p.sh., 1600 ALL / 16 EUR',
        active: 'Aktiv',
        inactive: 'Jo aktiv',
        add: 'Shto hotel',
        edit: 'Ndrysho',
        save: 'Ruaj',
        cancel: 'Anulo',
        delete: 'Fshi',
        confirmDelete: 'Fshi këtë hotel?',
        status: 'Statusi'
      },
      superAdmin: {
        title: '🔐 Super Admin',
        description: 'Konfiguro monitorimin e sigurisë dhe njoftimet e shëndetit përmes Telegram.',
        password: {
          title: 'Fjalëkalimi i Super Admin',
          description: 'Vendos një fjalëkalim për të mbrojtur aksesin në seksionin Super Admin. Ky fjalëkalim është i ndryshëm nga fjalëkalimi juaj i zakonshëm i admin.',
          password: 'Fjalëkalimi i Super Admin',
          passwordPlaceholder: 'Vendos fjalëkalim të ri',
          hint: 'Vendos një fjalëkalim të fortë për të mbrojtur seksionin Super Admin. Lëre bosh për të mbajtur fjalëkalimin aktual.',
          confirm: 'Konfirmo Fjalëkalimin',
          confirmPlaceholder: 'Konfirmo fjalëkalimin e ri',
          save: 'Ruaj Fjalëkalimin'
        },
        bot: {
          title: 'Boti i Monitorimit të Sigurisë',
          description: 'Konfiguro një ID bisede në Telegram për të marrë njoftime për shëndetin e faqes dhe përpjekjet e dështuara për hyrje. Tokeni i botit është konfiguruar në variablat e mjedisit.',
          chatId: 'ID e Bisedës në Telegram',
          placeholder: 'p.sh., 123456789',
          hint: 'ID-ja juaj e bisedës ku doni të merrni njoftime. Dërgoni një mesazh te boti juaj, pastaj vizitoni:',
          note: 'Tokeni i botit është konfiguruar në skedarin .env (SUPERADMIN_BOT_TOKEN) dhe nuk mund të ndryshohet nga UI.',
          save: 'Ruaj Cilësimet e Super Admin',
          test: 'Testo Bot'
        },
        health: {
          title: 'Shëndeti i Sistemit',
          description: 'Statusi aktual i sistemit dhe informacioni i monitorimit.',
          status: 'Statusi:',
          checking: 'Duke kontrolluar...',
          uptime: 'Koha e funksionimit:',
          lastCheck: 'Kontrolli i fundit:',
          failedLogins: 'Përpjekjet e dështuara për hyrje (24h):',
          refresh: 'Rifresko Statusin e Shëndetit'
        },
        clearDb: {
          title: '⚠️ Pastro të Gjithë Bazën e të Dhënave',
          description: 'Kjo do të fshijë PERGJITHMONË të GJITHA të dhënat nga baza e të dhënave duke përfshirë rezervimet, shoferët, hotelet dhe cilësimet. Kjo veprim kërkon verifikim 2FA përmes Telegram.',
          verificationCode: 'Kodi i Verifikimit',
          codePlaceholder: 'Vendos kodin 6-shifror nga Telegram',
          codeHint: 'Kontrollo Telegram-in tënd për kodin e verifikimit. Kodi skadon pas 5 minutash.',
          request: 'Kërko Pastrimin e Bazës së të Dhënave',
          verify: 'Pastro Bazën e të Dhënave'
        },
        modal: {
          title: '🔐 Akses Super Admin',
          requesting: 'Duke kërkuar kodin e verifikimit...',
          codeLabel: 'Kodi i Verifikimit',
          codePlaceholder: 'Vendos kodin 6-shifror',
          codeHint: 'Kontrollo Telegram-in Super Admin për kodin e verifikimit.',
          requestCode: 'Kërko Kod',
          verify: 'Verifiko'
        }
      },
      login: {
        username: 'Emri i përdoruesit',
        password: 'Fjalëkalimi',
        submit: 'Hyr',
        sending: 'Duke dërguar kod...',
        verifying: 'Duke verifikuar...',
        verify: 'Verifiko',
        usernamePlaceholder: 'Vendos emrin e përdoruesit',
        passwordPlaceholder: 'Vendos fjalëkalimin',
        codePlaceholder: 'Vendos kodin 6-shifror',
        error: {
          empty: 'Ju lutem vendosni emrin e përdoruesit dhe fjalëkalimin',
          invalidCode: 'Ju lutem vendosni një kod 6-shifror të vlefshëm',
          invalid: 'Kredenciale të pavlefshme',
          verifyFailed: 'Kodi i verifikimit i pavlefshëm',
          failed: 'Hyrja dështoi. Ju lutem provoni përsëri.',
          verificationFailed: 'Verifikimi dështoi. Ju lutem provoni përsëri.'
        },
        success: {
          codeSent: 'Kodi i verifikimit është dërguar në Telegram-in tuaj'
        }
      },
      admin: {
        title: 'Paneli i Administratorit',
        subtitle: 'Menaxho rezervimet, shoferët, hotelet dhe cilësimet'
      },
      modal: {
        booking: {
          when: 'Kur',
          route: 'Rruga',
          pickup: 'Nisja',
          dropoff: 'Destinacioni',
          name: 'Emri',
          phone: 'Telefoni',
          passenger: 'Pasagjeri',
          notes: 'Shënime',
          driver: 'Shoferi',
          assignDriver: 'Cakto shofer',
          unassigned: 'Pa caktuar',
          reservation: 'Rezervimi',
          save: 'Ruaj',
          confirm: 'Konfirmo',
          markCompleted: 'Shëno si të Përfunduar',
          cancel: 'Anulo Rezervimin',
          copy: 'Kopjo',
          contactWhatsApp: 'Kontakto përmes WhatsApp',
          close: 'Mbyll'
        }
      },
      actions: {
        save: 'Ruaj',
        cancel: 'Anulo',
        edit: 'Ndrysho',
        delete: 'Fshi',
        confirm: 'Konfirmo',
        refresh: 'Rifresko'
      },
      messages: {
        saved: 'U ruajt me sukses',
        deleted: 'U fshi me sukses',
        error: 'Ndodhi një gabim',
        loading: 'Duke ngarkuar...',
        noData: 'Nuk ka të dhëna'
      }
    }
  };

  let ADMIN_TOKEN = localStorage.getItem('ADMIN_TOKEN') || '';
  let currentView = 'driverrides'; // 'driverrides' is now the default
  let loadDriverRidesFn = null;
  
  // Login screen elements
  const loginScreen = document.getElementById('loginScreen');
  const adminPanel = document.getElementById('adminPanel');
  const loginForm = document.getElementById('loginForm');
  const loginUsername = document.getElementById('loginUsername');
  const loginPassword = document.getElementById('loginPassword');
  const twoFactorSection = document.getElementById('twoFactorSection');
  const twoFactorCode = document.getElementById('twoFactorCode');
  const loginError = document.getElementById('loginError');
  const loginSuccess = document.getElementById('loginSuccess');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  
  let twoFASessionId = null;
  let is2FAMode = false;
  
  // Check authentication on page load
  function checkAuth() {
    ADMIN_TOKEN = localStorage.getItem('ADMIN_TOKEN') || '';
    if (ADMIN_TOKEN) {
      showAdminPanel();
      return true;
    } else {
      showLoginScreen();
      return false;
    }
  }
  
  function showLoginScreen() {
    if (loginScreen) loginScreen.style.display = 'flex';
    if (adminPanel) adminPanel.style.display = 'none';
    if (twoFactorSection) twoFactorSection.style.display = 'none';
    if (loginUsername) loginUsername.value = '';
    if (loginPassword) loginPassword.value = '';
    if (twoFactorCode) twoFactorCode.value = '';
    is2FAMode = false;
    twoFASessionId = null;
  }
  
  function showAdminPanel() {
    if (loginScreen) loginScreen.style.display = 'none';
    if (adminPanel) adminPanel.style.display = 'block';
  }
  
  // Handle login form submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (loginError) loginError.style.display = 'none';
      if (loginSuccess) loginSuccess.style.display = 'none';
      
      if (is2FAMode) {
        // Step 2: Verify 2FA code
        const code = twoFactorCode?.value.trim() || '';
        if (!code || code.length !== 6) {
          if (loginError) {
            loginError.textContent = 'Please enter a valid 6-digit code';
            loginError.style.display = 'block';
          }
          return;
        }
        
        if (loginSubmitBtn) loginSubmitBtn.disabled = true;
        if (loginSubmitBtn) loginSubmitBtn.textContent = 'Verifying...';
        
        try {
          const res = await fetch('/api/admin/login/verify-2fa', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId: twoFASessionId, code })
          });
          
          const data = await res.json().catch(() => ({}));
          
          if (!res.ok || !data.ok) {
            if (loginError) {
              loginError.textContent = data.error || 'Invalid verification code';
              loginError.style.display = 'block';
            }
            if (twoFactorCode) twoFactorCode.value = '';
            if (twoFactorCode) twoFactorCode.focus();
            return;
          }
          
          // Login successful
          ADMIN_TOKEN = data.token || '';
          localStorage.setItem('ADMIN_TOKEN', ADMIN_TOKEN);
          if (tokenEl) tokenEl.value = ADMIN_TOKEN;
          
          showAdminPanel();
          await init();
        } catch (e) {
          if (loginError) {
            loginError.textContent = 'Verification failed. Please try again.';
            loginError.style.display = 'block';
          }
        } finally {
          if (loginSubmitBtn) loginSubmitBtn.disabled = false;
          if (loginSubmitBtn) loginSubmitBtn.textContent = 'Verify';
        }
      } else {
        // Step 1: Initial login - send 2FA code
        const username = loginUsername?.value.trim() || '';
        const password = loginPassword?.value.trim() || '';
        
        if (!username || !password) {
          if (loginError) {
            loginError.textContent = 'Please enter both username and password';
            loginError.style.display = 'block';
          }
          return;
        }
        
        if (loginSubmitBtn) loginSubmitBtn.disabled = true;
        if (loginSubmitBtn) loginSubmitBtn.textContent = 'Sending code...';
        
        try {
          const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });
          
          const data = await res.json().catch(() => ({}));
          
          if (!res.ok || !data.ok) {
            if (loginError) {
              loginError.textContent = data.error || 'Invalid credentials';
              loginError.style.display = 'block';
            }
            if (loginPassword) loginPassword.value = '';
            return;
          }
          
          if (data.requires2FA && data.sessionId) {
            // Show 2FA input
            is2FAMode = true;
            twoFASessionId = data.sessionId;
            if (twoFactorSection) twoFactorSection.style.display = 'block';
            if (loginSuccess) {
              loginSuccess.textContent = data.message || 'Verification code sent to your Telegram';
              loginSuccess.style.display = 'block';
            }
            if (twoFactorCode) {
              twoFactorCode.focus();
              twoFactorCode.value = '';
            }
            if (loginSubmitBtn) loginSubmitBtn.textContent = 'Verify Code';
          } else {
            // No 2FA required (fallback)
            ADMIN_TOKEN = data.token || '';
            localStorage.setItem('ADMIN_TOKEN', ADMIN_TOKEN);
            if (tokenEl) tokenEl.value = ADMIN_TOKEN;
            showAdminPanel();
            await init();
          }
        } catch (e) {
          if (loginError) {
            loginError.textContent = 'Login failed. Please try again.';
            loginError.style.display = 'block';
          }
        } finally {
          if (loginSubmitBtn) loginSubmitBtn.disabled = false;
          if (!is2FAMode && loginSubmitBtn) loginSubmitBtn.textContent = 'Login';
        }
      }
    });
  }
  
  if (ADMIN_TOKEN && tokenEl) tokenEl.value = ADMIN_TOKEN;

  let slotMinutes = 30; // default
  let timezone = 'UTC';

  // Initialize language selector
  if (langSelect) {
    langSelect.value = currentLang;
    langSelect.addEventListener('change', (e) => {
      currentLang = e.target.value;
      localStorage.setItem('ADMIN_LANG', currentLang);
      updateTranslations();
    });
  }

  // Update UI with translations
  function updateTranslations() {
    const t = translations[currentLang];
    if (!t) {
      console.warn('Translations not found for language:', currentLang);
      return;
    }

    // Helper function to get nested translation value
    const getTranslation = (obj, path) => {
      return path.split('.').reduce((current, key) => current?.[key], obj);
    };

    // Helper function to set text if element exists
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && text) el.textContent = text;
    };

    // Helper function to set placeholder if element exists
    const setPlaceholder = (id, text) => {
      const el = document.getElementById(id);
      if (el && text) el.placeholder = text;
    };

    // Translate elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translation = getTranslation(t, key);
      if (translation) el.textContent = translation;
    });

    // Translate elements with data-i18n-placeholder attribute
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translation = getTranslation(t, key);
      if (translation) el.placeholder = translation;
    });

    // Translate elements with data-i18n-title attribute
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      const translation = getTranslation(t, key);
      if (translation) el.title = translation;
    });

    // Update tabs
    if (tabCalendarBtn) tabCalendarBtn.textContent = t.tabs.calendar;
    if (tabDriverRidesBtn) tabDriverRidesBtn.textContent = t.tabs.driverRides;
    if (tabPastRidesBtn) tabPastRidesBtn.textContent = t.tabs.pastRides;
    if (tabHotelsBtn) tabHotelsBtn.textContent = t.tabs.hotels;
    if (tabSettingsBtn) tabSettingsBtn.textContent = t.tabs.settings;
    if (tabDriversBtn) tabDriversBtn.textContent = t.tabs.drivers;
    if (tabSuperAdminBtn) tabSuperAdminBtn.textContent = t.tabs.superAdmin;

    // Calendar panel
    setText('todayBtn', t.calendar.today);

    // Public site links
    document.querySelectorAll('a.btn-ghost').forEach(link => {
      if (link.textContent.includes('Public site') || link.textContent.includes('Faqja publike')) {
        link.textContent = t.calendar.publicSite;
      }
    });

    // Status filter
    if (statusFilterEl) {
      statusFilterEl.options[0].textContent = t.calendar.allStatuses;
      statusFilterEl.options[1].textContent = t.calendar.booked;
      statusFilterEl.options[2].textContent = t.calendar.confirmed;
      statusFilterEl.options[3].textContent = t.calendar.completed;
      statusFilterEl.options[4].textContent = t.calendar.cancelled;
    }

    // Driver filter
    if (driverFilterEl) {
      driverFilterEl.options[0].textContent = t.calendar.allDrivers;
      driverFilterEl.options[1].textContent = t.calendar.unassigned;
    }

    // Checkbox label for unassigned only
    const unassignedLabel = document.querySelector('label.checkbox-label');
    if (unassignedLabel) {
      const checkbox = unassignedLabel.querySelector('input');
      if (checkbox) {
        unassignedLabel.textContent = '';
        unassignedLabel.prepend(checkbox);
        unassignedLabel.appendChild(document.createTextNode(' ' + t.calendar.unassignedOnly));
      }
    }

    // Calendar legend
    const legendItems = document.querySelectorAll('#calendarLegend .legend-item');
    if (legendItems.length >= 5) {
      legendItems[0].innerHTML = `<span class="sw red"></span> ${t.calendar.legend.needsDriver}`;
      legendItems[1].innerHTML = `<span class="sw orange"></span> ${t.calendar.legend.needsConfirm}`;
      legendItems[2].innerHTML = `<span class="sw green"></span> ${t.calendar.legend.ready}`;
      legendItems[3].innerHTML = `<span class="sw done"></span> ${t.calendar.legend.done}`;
      legendItems[4].innerHTML = `<span class="sw cxl"></span> ${t.calendar.legend.cancelled}`;
    }

    // Calendar hint text
    const calendarHint = document.querySelector('#calendarLegend span[style*="margin-left:auto"]');
    if (calendarHint) {
      calendarHint.textContent = t.calendar.clickForDetails;
    }

    // Buttons
    if (refreshBtn) refreshBtn.textContent = t.calendar.refresh;
    if (exportBtn) exportBtn.textContent = t.calendar.exportCSV;

    // Past Rides Panel
    const pastRidesTitle = document.querySelector('#panelPastRides h2');
    if (pastRidesTitle) pastRidesTitle.textContent = t.pastRides.title;
    setText('refreshPastBtn', t.pastRides.refresh);
    setText('exportPastBtn', t.pastRides.exportCSV);

    const pastRidesLabels = document.querySelectorAll('#panelPastRides .stat-card .label');
    if (pastRidesLabels.length >= 2) {
      pastRidesLabels[0].textContent = t.pastRides.totalRides;
      pastRidesLabels[1].textContent = t.pastRides.revenue;
    }

    // Driver Rides Panel
    const driverRidesTitle = document.querySelector('#panelDriverRides h2');
    if (driverRidesTitle) driverRidesTitle.textContent = t.driverRides.title;

    // Driver Rides status filter
    const driverRidesStatusFilter = document.getElementById('driverRidesStatusFilter');
    if (driverRidesStatusFilter) {
      driverRidesStatusFilter.options[0].textContent = t.driverRides.allStatus;
      driverRidesStatusFilter.options[1].textContent = t.driverRides.booked;
      driverRidesStatusFilter.options[2].textContent = t.driverRides.completed;
      driverRidesStatusFilter.options[3].textContent = t.driverRides.cancelled;
    }

    setText('driverRidesRefreshBtn', t.driverRides.refresh);
    setText('driverRidesExportBtn', t.driverRides.exportCSV);
    setText('driverRidesPrintBtn', t.driverRides.print);

    const driverRidesLabels = document.querySelectorAll('#panelDriverRides .stat-card .label');
    if (driverRidesLabels.length >= 4) {
      driverRidesLabels[0].textContent = t.driverRides.totalRides;
      driverRidesLabels[1].textContent = t.driverRides.completed;
      driverRidesLabels[2].textContent = t.driverRides.pending;
      driverRidesLabels[3].textContent = t.driverRides.revenue;
    }

    // Settings Panel
    const settingsTitle = document.querySelector('#panelSettings h2');
    if (settingsTitle) settingsTitle.textContent = t.settings.title;

    // Price Settings
    const priceSettingsTitle = document.querySelector('#panelSettings .settings-card:nth-child(1) h3');
    if (priceSettingsTitle) priceSettingsTitle.textContent = t.settings.price.title;

    setText('saveSettingsBtn', t.settings.price.save);
    setPlaceholder('defaultPriceLabel', t.settings.price.placeholder);

    // Telegram Settings
    const telegramSettingsTitle = document.querySelector('#panelSettings .settings-card:nth-child(2) h3');
    if (telegramSettingsTitle) telegramSettingsTitle.textContent = t.settings.telegram.title;

    setText('saveTelegramSettingsBtn', t.settings.telegram.save);

    // Capacity Settings
    const capacitySettingsTitle = document.querySelector('#panelSettings .settings-card:nth-child(3) h3');
    if (capacitySettingsTitle) capacitySettingsTitle.textContent = t.settings.capacity.title;

    setText('saveCapacitySettingsBtn', t.settings.capacity.save);

    // Banner Settings
    const bannerSettingsTitle = document.querySelector('#panelSettings .settings-card:nth-child(4) h3');
    if (bannerSettingsTitle) bannerSettingsTitle.textContent = t.settings.banner.title;

    setText('saveSiteBannerBtn', t.settings.banner.save);

    // Drivers Panel
    const driversTitle = document.querySelector('#panelDrivers h2');
    if (driversTitle) driversTitle.textContent = t.drivers.title;

    setText('addDriverBtn', t.drivers.add);
    setPlaceholder('newDriverName', t.drivers.namePlaceholder);
    setPlaceholder('newDriverPhone', t.drivers.phonePlaceholder);
    setPlaceholder('newDriverPlate', t.drivers.carPlatePlaceholder);
    setPlaceholder('newDriverCar', t.drivers.carPlaceholder);

    // Hotels Panel
    const hotelsTitle = document.querySelector('#panelHotels h2');
    if (hotelsTitle) hotelsTitle.textContent = t.hotels.title;

    setText('createHotelBtn', t.hotels.add);
    setPlaceholder('hotelSlug', t.hotels.slugPlaceholder);
    setPlaceholder('hotelName', t.hotels.displayNamePlaceholder);
    setPlaceholder('hotelPrice', t.hotels.pricePlaceholder);

    // Hotel active select
    const hotelActiveSelect = document.getElementById('hotelActive');
    if (hotelActiveSelect) {
      hotelActiveSelect.options[0].textContent = t.hotels.active;
      hotelActiveSelect.options[1].textContent = t.hotels.inactive;
    }

    // Admin Header
    const adminTitle = document.querySelector('.admin-header h1');
    if (adminTitle) adminTitle.textContent = t.admin.title;
    const adminSubtitle = document.querySelector('.admin-header p');
    if (adminSubtitle) adminSubtitle.textContent = t.admin.subtitle;

    // Login Page
    setText('loginTitle', t.login.title);
    setText('loginSubtitle', t.login.subtitle);
    setText('loginUsernameLabel', t.login.username);
    setText('loginPasswordLabel', t.login.password);
    setText('loginSubmitBtn', t.login.submit);
    setPlaceholder('loginUsername', t.login.usernamePlaceholder);
    setPlaceholder('loginPassword', t.login.passwordPlaceholder);

    // Super Admin Panel
    const superAdminTitle = document.querySelector('#panelSuperAdmin h2');
    if (superAdminTitle) superAdminTitle.textContent = t.superAdmin.title;

    setText('saveSuperAdminPasswordBtn', t.superAdmin.password.save);
    setText('saveSuperAdminSettingsBtn', t.superAdmin.bot.save);
    setText('testSuperAdminBotBtn', t.superAdmin.bot.test);
    setText('refreshHealthBtn', t.superAdmin.health.refresh);
    setText('clearDbRequestBtn', t.superAdmin.clearDb.request);
    setText('clearDbVerifyBtn', t.superAdmin.clearDb.verify);

    // Login screen
    setText('loginTitle', 'Admin Login'); // Keep English for security
    setText('loginUsernameLabel', t.login.username);
    setText('loginPasswordLabel', t.login.password);
    setText('twoFactorCodeLabel', t.superAdmin.clearDb.verificationCode);
    setPlaceholder('loginUsername', t.login.usernamePlaceholder);
    setPlaceholder('loginPassword', t.login.passwordPlaceholder);
    setPlaceholder('twoFactorCode', t.login.codePlaceholder);
  }

  // Apply initial translations on load
  try {
    updateTranslations();
  } catch (e) {
    console.error('Translation error:', e);
  }

  // UI settings state
  let ui = {
    hStart: parseInt(localStorage.getItem('ADMIN_H_START') || '0', 10),
    hEnd: parseInt(localStorage.getItem('ADMIN_H_END') || '24', 10),
    hourPx: parseInt(localStorage.getItem('ADMIN_SLOT_HEIGHT') || '48', 10),
    status: localStorage.getItem('ADMIN_STATUS_FILTER') || 'all',
    driver: localStorage.getItem('ADMIN_DRIVER_FILTER') || 'all',
    unassignedOnly: localStorage.getItem('ADMIN_UNASSIGNED_ONLY') === '1'
  };

  let bookings = [];
  let drivers = [];
  let selectedBooking = null;

  // --- Tabs logic ---
  const tabSuperAdminBtn = document.getElementById('tabSuperAdmin');
  const panelSuperAdmin = document.getElementById('panelSuperAdmin');
  const superAdminPasswordModal = document.getElementById('superAdminPasswordModal');
  
  // Add close handler for Super Admin modal X button
  if (superAdminPasswordModal) {
    const superAdminCloseBtn = superAdminPasswordModal.querySelector('.modal-close');
    if (superAdminCloseBtn) {
      superAdminCloseBtn.onclick = () => {
        superAdminPasswordModal.close();
      };
    }
  }
  const superAdmin2FACodeInput = document.getElementById('superAdmin2FACodeInput');
  const superAdmin2FACodeField = document.getElementById('superAdmin2FACodeField');
  const superAdmin2FAMessage = document.getElementById('superAdmin2FAMessage');
  const superAdmin2FARequestBtn = document.getElementById('superAdmin2FARequestBtn');
  const superAdminPasswordSubmit = document.getElementById('superAdminPasswordSubmit');
  const superAdminPasswordCancel = document.getElementById('superAdminPasswordCancel');
  const superAdminPasswordError = document.getElementById('superAdminPasswordError');
  
  // Super Admin authentication state - always require 2FA (no session storage)
  let superAdminAuthenticated = false;
  let currentSuperAdmin2FASessionId = null;
  
  async function requestSuperAdmin2FA() {
    try {
      const res = await fetch('/api/admin/superadmin/request-2fa', {
        method: 'POST',
        headers: adminHeaders()
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to request verification code');
      }
      return data.sessionId;
    } catch (e) {
      console.error('Failed to request 2FA:', e);
      return null;
    }
  }
  
  async function verifySuperAdmin2FA(sessionId, code) {
    try {
      const res = await fetch('/api/admin/superadmin/verify-2fa', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({ sessionId, code })
      });
      const data = await res.json().catch(() => ({}));
      return res.ok && data.ok === true;
    } catch (e) {
      return false;
    }
  }
  
  async function showSuperAdminPasswordPrompt() {
    if (!superAdminPasswordModal) return false;
    
    return new Promise((resolve) => {
      // Reset UI
      if (superAdmin2FACodeInput) superAdmin2FACodeInput.value = '';
      if (superAdminPasswordError) {
        superAdminPasswordError.style.display = 'none';
        superAdminPasswordError.textContent = '';
      }
      if (superAdmin2FACodeField) superAdmin2FACodeField.style.display = 'none';
      if (superAdmin2FARequestBtn) superAdmin2FARequestBtn.style.display = 'none';
      if (superAdminPasswordSubmit) superAdminPasswordSubmit.style.display = 'none';
      if (superAdmin2FAMessage) {
        superAdmin2FAMessage.textContent = 'Requesting verification code...';
      }
      
      superAdminPasswordModal.showModal();
      currentSuperAdmin2FASessionId = null;
      
      // Auto-request 2FA code on open
      requestSuperAdmin2FA().then(sessionId => {
        if (sessionId) {
          currentSuperAdmin2FASessionId = sessionId;
          if (superAdmin2FAMessage) {
            superAdmin2FAMessage.textContent = 'Verification code sent to your Super Admin Telegram. Enter the code below.';
          }
          if (superAdmin2FACodeField) superAdmin2FACodeField.style.display = 'block';
          if (superAdminPasswordSubmit) superAdminPasswordSubmit.style.display = 'block';
          if (superAdmin2FACodeInput) {
            setTimeout(() => superAdmin2FACodeInput.focus(), 100);
          }
        } else {
          if (superAdmin2FAMessage) {
            superAdmin2FAMessage.textContent = 'Failed to send verification code. Please try again.';
          }
          if (superAdmin2FARequestBtn) superAdmin2FARequestBtn.style.display = 'block';
        }
      });
      
      const handleRequestCode = async () => {
        if (superAdmin2FAMessage) {
          superAdmin2FAMessage.textContent = 'Requesting verification code...';
        }
        if (superAdmin2FARequestBtn) superAdmin2FARequestBtn.disabled = true;
        
        const sessionId = await requestSuperAdmin2FA();
        if (sessionId) {
          currentSuperAdmin2FASessionId = sessionId;
          if (superAdmin2FAMessage) {
            superAdmin2FAMessage.textContent = 'Verification code sent to your Super Admin Telegram. Enter the code below.';
          }
          if (superAdmin2FACodeField) superAdmin2FACodeField.style.display = 'block';
          if (superAdminPasswordSubmit) superAdminPasswordSubmit.style.display = 'block';
          if (superAdmin2FARequestBtn) superAdmin2FARequestBtn.style.display = 'none';
          if (superAdmin2FACodeInput) {
            setTimeout(() => superAdmin2FACodeInput.focus(), 100);
          }
        } else {
          if (superAdmin2FAMessage) {
            superAdmin2FAMessage.textContent = 'Failed to send verification code. Please try again.';
          }
          if (superAdminPasswordError) {
            superAdminPasswordError.textContent = 'Failed to send verification code. Check your Super Admin bot configuration.';
            superAdminPasswordError.style.display = 'block';
          }
        }
        if (superAdmin2FARequestBtn) superAdmin2FARequestBtn.disabled = false;
      };
      
      const handleSubmit = async (e) => {
        e.preventDefault();
        const code = superAdmin2FACodeInput?.value?.trim() || '';
        
        if (!code) {
          if (superAdminPasswordError) {
            superAdminPasswordError.textContent = 'Verification code is required';
            superAdminPasswordError.style.display = 'block';
          }
          return;
        }
        
        if (!currentSuperAdmin2FASessionId) {
          if (superAdminPasswordError) {
            superAdminPasswordError.textContent = 'Please request a verification code first';
            superAdminPasswordError.style.display = 'block';
          }
          return;
        }
        
        if (superAdminPasswordSubmit) superAdminPasswordSubmit.disabled = true;
        
        const isValid = await verifySuperAdmin2FA(currentSuperAdmin2FASessionId, code);
        
        if (isValid) {
          superAdminAuthenticated = true;
          // Don't store in sessionStorage - require 2FA every time
          superAdminPasswordModal.close();
          resolve(true);
        } else {
          if (superAdminPasswordError) {
            superAdminPasswordError.textContent = 'Invalid or expired verification code';
            superAdminPasswordError.style.display = 'block';
          }
          if (superAdmin2FACodeInput) {
            superAdmin2FACodeInput.value = '';
            superAdmin2FACodeInput.focus();
          }
        }
        
        if (superAdminPasswordSubmit) superAdminPasswordSubmit.disabled = false;
      };
      
      const handleCancel = () => {
        currentSuperAdmin2FASessionId = null;
        superAdminPasswordModal.close();
        resolve(false);
      };
      
      if (superAdmin2FARequestBtn) {
        superAdmin2FARequestBtn.onclick = handleRequestCode;
      }
      if (superAdminPasswordSubmit) {
        superAdminPasswordSubmit.onclick = handleSubmit;
      }
      if (superAdminPasswordCancel) {
        superAdminPasswordCancel.onclick = handleCancel;
      }
      
      // Handle Enter key
      if (superAdmin2FACodeInput) {
        superAdmin2FACodeInput.onkeydown = (e) => {
          if (e.key === 'Enter') {
            handleSubmit(e);
          }
        };
      }
      
      // Handle modal close
      superAdminPasswordModal.addEventListener('close', () => {
        currentSuperAdmin2FASessionId = null;
        if (!superAdminAuthenticated) {
          resolve(false);
        }
      });
    });
  }
  
  let currentActiveTab = null;
  
  function activateTab(tab){
    const name = (tab||'').toLowerCase();
    
    // Reset super admin auth when switching away from superadmin tab
    if (currentActiveTab === 'superadmin' && name !== 'superadmin') {
      superAdminAuthenticated = false;
    }
    
    // Special handling for superadmin tab - require 2FA every time
    if (name === 'superadmin' && !superAdminAuthenticated) {
      showSuperAdminPasswordPrompt().then(authenticated => {
        if (authenticated) {
          currentActiveTab = 'superadmin';
          activateTab('superadmin'); // Retry after authentication
        }
      });
      return;
    }
    
    currentActiveTab = name;
    
    // buttons
    [tabCalendarBtn, tabDriverRidesBtn, tabPastRidesBtn, tabHotelsBtn, tabSettingsBtn, tabDriversBtn, tabSuperAdminBtn].forEach(btn=>{
      if (!btn) return;
      const isActive = (btn === tabCalendarBtn && name==='calendar')
        || (btn === tabDriverRidesBtn && name==='driverrides') 
        || (btn === tabPastRidesBtn && name==='pastrides')
        || (btn === tabHotelsBtn && name==='hotels') 
        || (btn === tabSettingsBtn && name==='settings') 
        || (btn === tabDriversBtn && name==='drivers')
        || (btn === tabSuperAdminBtn && name==='superadmin');
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    // panels
    if (panelCalendar) panelCalendar.hidden = name !== 'calendar';
    if (panelDriverRides) panelDriverRides.hidden = name !== 'driverrides';
    if (panelPastRides) panelPastRides.hidden = name !== 'pastrides';
    if (panelHotels) panelHotels.hidden = name !== 'hotels';
    if (panelSettings) panelSettings.hidden = name !== 'settings';
    if (panelDrivers) panelDrivers.hidden = name !== 'drivers';
    if (panelSuperAdmin) panelSuperAdmin.hidden = name !== 'superadmin';
    try { localStorage.setItem('ADMIN_TAB', name); } catch {}
    // Lazy load per tab
    if (name === 'calendar') { refresh(); }
    if (name === 'driverrides') { loadDriverRidesTab(); }
    if (name === 'hotels') { loadHotels(); }
    if (name === 'settings') { loadSettings(); }
    if (name === 'drivers') { loadDriversAdmin(); }
    if (name === 'superadmin') { loadSuperAdminSettings(); refreshHealthStatus(); }
  }

  function setAdvancedOpen(open){
    if (!advancedPanel || !advToggleBtn) return;
    advancedPanel.hidden = !open;
    advToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    try { localStorage.setItem('ADMIN_ADV_OPEN', open ? '1' : '0'); } catch {}
  }

  init();

  async function init() {
    // Check authentication first
    if (!checkAuth()) {
      return; // Show login screen
    }
    
    if (tokenEl) tokenEl.value = ADMIN_TOKEN;

    try {
      const cfg = await fetch('/api/public-config').then(r=>r.json());
      slotMinutes = cfg.slotMinutes || 30;
      timezone = cfg.timezone || 'UTC';
    } catch {}

    // Initialize calendar dates first before activating tab
    let currentViewMonth = new Date().getMonth();
    let currentViewYear = new Date().getFullYear();

    function updateCalendarDates() {
      const firstDay = new Date(currentViewYear, currentViewMonth, 1);
      const lastDay = new Date(currentViewYear, currentViewMonth + 1, 0);
      fromEl.value = isoDate(firstDay);
      toEl.value = isoDate(lastDay);
      localStorage.setItem('ADMIN_FROM', fromEl.value);
      localStorage.setItem('ADMIN_TO', toEl.value);
    }

    function updateMonthDisplay() {
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                          'July', 'August', 'September', 'October', 'November', 'December'];
      const monthNameEl = document.getElementById('calendarMonthName');
      const yearNameEl = document.getElementById('calendarYearName');
      if (monthNameEl) monthNameEl.textContent = monthNames[currentViewMonth];
      if (yearNameEl) yearNameEl.textContent = currentViewYear;
    }

    updateCalendarDates();
    updateMonthDisplay();

    // Tabs: restore last active and wire handlers
    try {
      const last = (localStorage.getItem('ADMIN_TAB') || 'calendar');
      activateTab(last);
    } catch { activateTab('calendar'); }
    if (tabCalendarBtn) tabCalendarBtn.addEventListener('click', ()=>activateTab('calendar'));
    if (tabDriverRidesBtn) tabDriverRidesBtn.addEventListener('click', ()=>activateTab('driverrides'));
    if (tabHotelsBtn) tabHotelsBtn.addEventListener('click', ()=>activateTab('hotels'));
    if (tabSettingsBtn) tabSettingsBtn.addEventListener('click', ()=>activateTab('settings'));
    if (tabDriversBtn) tabDriversBtn.addEventListener('click', ()=>activateTab('drivers'));
    if (tabPastRidesBtn) {
      function formatDateTime(date, time) {
        const d = new Date(date + 'T' + time);
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayName = days[d.getUTCDay()];
        return `${dayName}, ${date}<br>${time}`;
      }

      function renderPastRidesList(bookings) {
        const listEl = document.getElementById('pastRidesList');
        const totalRidesEl = document.getElementById('totalRides');
        const totalRevenueEl = document.getElementById('totalRevenue');
        
        if (!bookings || bookings.length === 0) {
          listEl.innerHTML = '<div style="padding:16px;color:var(--muted)">No completed rides in the last 30 days.</div>';
          totalRidesEl.textContent = '0';
          totalRevenueEl.textContent = '0';
          return;
        }

        // Calculate totals (assuming 16 EUR per ride)
        const pricePerRide = 16; // EUR
        const totalRides = bookings.length;
        const totalRevenue = totalRides * pricePerRide;

        // Update totals display
        totalRidesEl.textContent = totalRides;
        totalRevenueEl.textContent = totalRevenue;

        // Render list
        const rows = bookings.map(b => `
          <div class="past-ride-item">
            <div class="date">${formatDateTime(b.date, b.time)}</div>
            <div class="details">
              <div class="route">📍 ${escapeHtml(b.pickup)} → ${escapeHtml(b.dropoff)}</div>
              <div class="info">
                ${escapeHtml(b.name)} · ${escapeHtml(b.phone)}
                ${b.driverName ? `<br>Driver: ${escapeHtml(b.driverName)}` : ''}
                ${b.reservationNumber ? `<br>Reservation: ${escapeHtml(b.reservationNumber)}` : ''}
              </div>
            </div>
            <div class="price">16 EUR</div>
          </div>
        `).join('');

        listEl.innerHTML = rows;
      }

      async function loadPastRides() {
        try {
          const listEl = document.getElementById('pastRidesList');
          if (!listEl) return;
          listEl.innerHTML = '<div style="padding:16px;color:var(--muted)">Loading completed rides…</div>';
          const res = await fetch('/api/admin/bookings?past=true', { headers: adminHeaders() });
          if (res.status === 401) { redirectToLogin(); return; }
          const data = await res.json();
          if (!data.ok) throw new Error('Failed to load completed rides');
          const bookings = data.bookings || [];
          renderPastRidesList(bookings);
          return bookings;
        } catch(e) {
          console.error(e);
          const listEl = document.getElementById('pastRidesList');
          if (listEl) {
            listEl.innerHTML = '<div style="padding:16px;color:var(--danger)">Failed to load completed rides</div>';
          }
          return [];
        }
      }

      tabPastRidesBtn.addEventListener('click', () => {
        activateTab('pastrides');
        loadPastRides();
      });

      if (refreshPastBtn) {
        refreshPastBtn.addEventListener('click', loadPastRides);
      }

      if (exportPastBtn) {
        exportPastBtn.addEventListener('click', async () => {
          try {
            const bookings = await loadPastRides();
            if (!bookings || bookings.length === 0) {
              showToast('No completed rides to export', 'info');
              return;
            }
            const headers = ['id','orderId','date','time','status','pickup','dropoff','name','phone','driverName','reservationNumber'];
            const lines = [headers.join(',')];
            for (const b of bookings) {
              const vals = headers.map(h => {
                const v = b[h] == null ? '' : String(b[h]);
                return '"' + v.replace(/"/g, '""') + '"';
              });
              lines.push(vals.join(','));
            }
            const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `completed_rides.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          } catch(e) {
            showToast('Failed to export completed rides', 'error');
          }
        });
      }
    }

    // Advanced panel toggle
    try {
      const open = localStorage.getItem('ADMIN_ADV_OPEN') === '1';
      setAdvancedOpen(open);
    } catch { setAdvancedOpen(false); }
    if (advToggleBtn) advToggleBtn.addEventListener('click', ()=>{
      const isOpen = advToggleBtn.getAttribute('aria-expanded') === 'true';
      setAdvancedOpen(!isOpen);
    });

    // Load settings
    await loadSettings();

    // Apply UI settings to controls
    if (startHourEl) startHourEl.value = String(ui.hStart).padStart(2,'0');
    if (endHourEl) endHourEl.value = String(ui.hEnd).padStart(2,'0');
    if (slotHeightEl) slotHeightEl.value = String(ui.hourPx);
    if (statusFilterEl) statusFilterEl.value = ui.status;
    if (driverFilterEl) driverFilterEl.value = ui.driver;
    if (unassignedOnlyEl) unassignedOnlyEl.checked = !!ui.unassignedOnly;

    // Force a one-time migration to 24h view by default
    try {
      const applied = localStorage.getItem('ADMIN_24H_DEFAULT_APPLIED') === '1';
      if (!applied) {
        ui.hStart = 0; ui.hEnd = 24;
        if (startHourEl) startHourEl.value = '00';
        if (endHourEl) endHourEl.value = '24';
        localStorage.setItem('ADMIN_H_START', '0');
        localStorage.setItem('ADMIN_H_END', '24');
        localStorage.setItem('ADMIN_24H_DEFAULT_APPLIED', '1');
      }
    } catch {}

    const prevMonthBtn = document.getElementById('prevMonthBtn');
    const nextMonthBtn = document.getElementById('nextMonthBtn');
    const todayBtn = document.getElementById('todayBtn');

    if (prevMonthBtn) {
      prevMonthBtn.addEventListener('click', () => {
        currentViewMonth--;
        if (currentViewMonth < 0) {
          currentViewMonth = 11;
          currentViewYear--;
        }
        updateCalendarDates();
        updateMonthDisplay();
        refresh();
      });
    }

    if (nextMonthBtn) {
      nextMonthBtn.addEventListener('click', () => {
        currentViewMonth++;
        if (currentViewMonth > 11) {
          currentViewMonth = 0;
          currentViewYear++;
        }
        updateCalendarDates();
        updateMonthDisplay();
        refresh();
      });
    }

    if (todayBtn) {
      todayBtn.addEventListener('click', () => {
        const today = new Date();
        currentViewMonth = today.getMonth();
        currentViewYear = today.getFullYear();
        updateCalendarDates();
        updateMonthDisplay();
        refresh();
      });
    }

    fromEl.addEventListener('change', () => {
      // Parse the new date to update navigation
      const fromDate = new Date(fromEl.value + 'T00:00:00');
      if (!isNaN(fromDate.getTime())) {
        currentViewMonth = fromDate.getMonth();
        currentViewYear = fromDate.getFullYear();
        updateMonthDisplay();
      }
      localStorage.setItem('ADMIN_FROM', fromEl.value);
      refresh();
    });
    toEl.addEventListener('change', () => { localStorage.setItem('ADMIN_TO', toEl.value); refresh(); });

    // Debounce function for filter changes
    let renderTimeout = null;
    function debouncedRender() {
      if (renderTimeout) clearTimeout(renderTimeout);
      renderTimeout = setTimeout(() => {
        renderCalendar(fromEl.value, toEl.value, bookings);
      }, 150);
    }

    if (statusFilterEl) statusFilterEl.addEventListener('change', () => { ui.status = statusFilterEl.value; localStorage.setItem('ADMIN_STATUS_FILTER', ui.status); debouncedRender(); });
    if (driverFilterEl) driverFilterEl.addEventListener('change', () => { ui.driver = driverFilterEl.value; localStorage.setItem('ADMIN_DRIVER_FILTER', ui.driver); debouncedRender(); });
    if (unassignedOnlyEl) unassignedOnlyEl.addEventListener('change', () => { ui.unassignedOnly = unassignedOnlyEl.checked; localStorage.setItem('ADMIN_UNASSIGNED_ONLY', ui.unassignedOnly ? '1' : '0'); debouncedRender(); });
    if (startHourEl) startHourEl.addEventListener('change', () => { ui.hStart = parseInt(startHourEl.value,10); localStorage.setItem('ADMIN_H_START', String(ui.hStart)); debouncedRender(); });
    if (endHourEl) endHourEl.addEventListener('change', () => { ui.hEnd = parseInt(endHourEl.value,10); localStorage.setItem('ADMIN_H_END', String(ui.hEnd)); debouncedRender(); });
    if (slotHeightEl) slotHeightEl.addEventListener('change', () => { ui.hourPx = parseInt(slotHeightEl.value,10); localStorage.setItem('ADMIN_SLOT_HEIGHT', String(ui.hourPx)); debouncedRender(); });
    if (refreshBtn) refreshBtn.addEventListener('click', refresh);
    if (exportBtn) exportBtn.addEventListener('click', exportCSV);
    
    // View toggle: Calendar vs Driver Rides
    const viewDriverBtn = document.getElementById('viewDriverBtn');
    const calendarEl = document.getElementById('calendar');
    const driverRidesView = document.getElementById('driverRidesView');
    const calendarLegend = document.getElementById('calendarLegend');
    const printDriverBtn = document.getElementById('printDriverBtn');
    const whatsappBtn = document.getElementById('whatsappBtn');
    const driverRidesDate = document.getElementById('driverRidesDate');
    const driverRidesDriverSelect = document.getElementById('driverRidesDriverSelect');
    const driverRidesList = document.getElementById('driverRidesList');
    
    function switchView(view) {
      currentView = view;
      if (view === 'calendar') {
        if (calendarEl) calendarEl.style.display = 'grid';
        if (driverRidesView) driverRidesView.style.display = 'none';
        if (calendarLegend) calendarLegend.style.display = 'flex';
        if (printDriverBtn) printDriverBtn.style.display = 'none';
        if (whatsappBtn) whatsappBtn.style.display = 'none';
        if (viewDriverBtn) {
          viewDriverBtn.classList.remove('btn-primary');
          viewDriverBtn.classList.add('btn-ghost');
        }
      } else {
        if (calendarEl) calendarEl.style.display = 'none';
        if (driverRidesView) driverRidesView.style.display = 'block';
        if (calendarLegend) calendarLegend.style.display = 'none';
        if (printDriverBtn) printDriverBtn.style.display = 'inline-block';
        if (whatsappBtn) whatsappBtn.style.display = 'inline-block';
        if (viewDriverBtn) {
          viewDriverBtn.classList.add('btn-primary');
          viewDriverBtn.classList.remove('btn-ghost');
        }
        if (loadDriverRidesFn) loadDriverRidesFn();
      }
    }
    
    if (viewDriverBtn) viewDriverBtn.addEventListener('click', () => switchView('driver'));
    
    // Back to calendar button
    const backToCalendarBtn = document.getElementById('backToCalendarBtn');
    if (backToCalendarBtn) {
      backToCalendarBtn.addEventListener('click', () => switchView('calendar'));
    }
    
    loadDriverRidesFn = function loadDriverRides() {
      if (!driverRidesList || !driverRidesDate) return;
      const selectedDate = driverRidesDate.value || new Date().toISOString().slice(0,10);
      const selectedDriverId = driverRidesDriverSelect ? driverRidesDriverSelect.value : '';
      
      // Require driver selection
      if (!selectedDriverId) {
        driverRidesList.innerHTML = '<div style="padding:24px; text-align:center; color:var(--muted)">Please select a driver to view their rides.</div>';
        return;
      }
      
      const selectedDriver = drivers.find(d => d.id == selectedDriverId);
      if (!selectedDriver) {
        driverRidesList.innerHTML = '<div style="padding:24px; text-align:center; color:var(--muted)">Driver not found.</div>';
        return;
      }
      
      // Filter bookings for selected driver and date
      const dayBookings = bookings.filter(b => 
        b.date === selectedDate && 
        b.status !== 'cancelled' && 
        b.driverId == selectedDriverId
      );
      
      // Sort by time
      dayBookings.sort((a, b) => a.time.localeCompare(b.time));
      
      if (dayBookings.length === 0) {
        driverRidesList.innerHTML = `<div style="padding:24px; text-align:center; color:var(--muted)">No rides found for ${escapeHtml(selectedDriver.name)} on ${selectedDate}.</div>`;
        return;
      }
      
      const ridesHtml = dayBookings.map(b => `
        <div class="driver-ride-item ${b.status}">
          <div class="driver-ride-header">
            <div class="driver-ride-time">${escapeHtml(b.time)}</div>
            ${b.reservationNumber ? `<div class="driver-ride-reservation">${escapeHtml(b.reservationNumber)}</div>` : ''}
          </div>
          <div class="driver-ride-details">
            <div class="driver-ride-detail">
              <strong>Pickup</strong>
              ${escapeHtml(b.pickup || 'N/A')}
            </div>
            <div class="driver-ride-detail">
              <strong>Dropoff</strong>
              ${escapeHtml(b.dropoff || 'N/A')}
            </div>
            <div class="driver-ride-detail">
              <strong>Passenger</strong>
              ${escapeHtml(b.name || 'N/A')}
            </div>
            <div class="driver-ride-detail">
              <strong>Phone</strong>
              ${escapeHtml(b.phone || 'N/A')}
            </div>
            ${b.flightNumber ? `
            <div class="driver-ride-detail">
              <strong>Flight</strong>
              ${escapeHtml(b.flightNumber)}
            </div>
            ` : ''}
            ${b.notes ? `
            <div class="driver-ride-detail" style="grid-column:1/-1;">
              <strong>Notes</strong>
              ${escapeHtml(b.notes)}
            </div>
            ` : ''}
          </div>
        </div>
      `).join('');
      
      const html = `
        <div class="driver-rides-day">
          <h3>${escapeHtml(selectedDriver.name)}${selectedDriver.phone ? ` · ${escapeHtml(selectedDriver.phone)}` : ''}</h3>
          <div class="driver-rides-list">${ridesHtml}</div>
        </div>
      `;
      
      driverRidesList.innerHTML = html;
    };
    
    function populateDriverRidesSelect() {
      if (!driverRidesDriverSelect) return;
      const current = driverRidesDriverSelect.value;
      driverRidesDriverSelect.innerHTML = '<option value="">Select Driver</option>' +
        drivers.map(d => `<option value="${d.id}">${escapeHtml(d.name)}${d.phone?` (${escapeHtml(d.phone)})`:''}</option>`).join('');
      driverRidesDriverSelect.value = current;
    }
    
    function printDriverRides() {
      const selectedDate = driverRidesDate.value || new Date().toISOString().slice(0,10);
      const selectedDriverId = driverRidesDriverSelect.value;
      
      // Require driver selection
      if (!selectedDriverId) {
        showToast('Ju lutem zgjidhni një shofer', 'info');
        return;
      }
      
      const selectedDriver = drivers.find(d => d.id == selectedDriverId);
      if (!selectedDriver) {
        showToast('Shoferi nuk u gjet', 'error');
        return;
      }
      
      // Filter bookings for selected driver and date
      const dayBookings = bookings.filter(b => 
        b.date === selectedDate && 
        b.status !== 'cancelled' && 
        b.driverId == selectedDriverId
      );
      
      if (dayBookings.length === 0) {
        showToast('Nuk u gjetën udhëtime për këtë shofer në këtë datë', 'info');
        return;
      }
      
      // Sort by time
      dayBookings.sort((a, b) => a.time.localeCompare(b.time));
      
      // Format date for display
      const dateObj = new Date(selectedDate + 'T00:00:00');
      const dateFormatted = dateObj.toLocaleDateString('sq-AL', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      const printWindow = window.open('', '_blank');
      
      let printContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Udhëtimet Ditore - ${selectedDate}</title>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #10b981; margin-bottom: 10px; font-size: 24px; }
            h2 { color: #059669; margin-top: 20px; margin-bottom: 15px; border-bottom: 2px solid #10b981; padding-bottom: 5px; font-size: 18px; }
            .driver-info { background: #f0fdf4; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #10b981; }
            .driver-info p { margin: 5px 0; }
            .ride { margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; border-left: 4px solid #10b981; border-radius: 8px; background: #fff; }
            .ride-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee; }
            .ride-time { font-weight: bold; font-size: 20px; color: #10b981; }
            .ride-reservation { background: #f3f4f6; padding: 5px 10px; border-radius: 4px; font-size: 12px; color: #666; }
            .ride-details { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 10px; }
            .ride-detail { margin-bottom: 10px; }
            .ride-detail strong { display: block; color: #666; font-size: 11px; text-transform: uppercase; margin-bottom: 5px; font-weight: 600; }
            .ride-detail span { color: #111; font-size: 14px; }
            @media print { 
              body { padding: 10px; }
              .ride { page-break-inside: avoid; }
              @page { margin: 1cm; }
            }
          </style>
        </head>
        <body>
          <h1>Udhëtimet Ditore - ${dateFormatted}</h1>
          <div class="driver-info">
            <p><strong>Shofer:</strong> ${escapeHtml(selectedDriver.name)}</p>
            ${selectedDriver.phone ? `<p><strong>Telefon:</strong> ${escapeHtml(selectedDriver.phone)}</p>` : ''}
            ${selectedDriver.carPlate ? `<p><strong>Targë:</strong> ${escapeHtml(selectedDriver.carPlate)}</p>` : ''}
            ${selectedDriver.car ? `<p><strong>Makina:</strong> ${escapeHtml(selectedDriver.car)}</p>` : ''}
            <p><strong>Numri i Udhëtimeve:</strong> ${dayBookings.length}</p>
          </div>
      `;
      
      dayBookings.forEach((b, index) => {
        printContent += `
          <div class="ride">
            <div class="ride-header">
              <div class="ride-time">${escapeHtml(b.time)}</div>
              ${b.reservationNumber ? `<div class="ride-reservation">Rezervimi: ${escapeHtml(b.reservationNumber)}</div>` : ''}
            </div>
            <div class="ride-details">
              <div class="ride-detail">
                <strong>Nga</strong>
                <span>${escapeHtml(b.pickup || 'N/A')}</span>
              </div>
              <div class="ride-detail">
                <strong>Deri</strong>
                <span>${escapeHtml(b.dropoff || 'N/A')}</span>
              </div>
              <div class="ride-detail">
                <strong>Pasagjer</strong>
                <span>${escapeHtml(b.name || 'N/A')}</span>
              </div>
              <div class="ride-detail">
                <strong>Telefon</strong>
                <span>${escapeHtml(b.phone || 'N/A')}</span>
              </div>
              ${b.flightNumber ? `
              <div class="ride-detail">
                <strong>Fluturim</strong>
                <span>${escapeHtml(b.flightNumber)}</span>
              </div>
              ` : ''}
              ${b.notes ? `
              <div class="ride-detail" style="grid-column:1/-1;">
                <strong>Shënime</strong>
                <span>${escapeHtml(b.notes)}</span>
              </div>
              ` : ''}
            </div>
          </div>
        `;
      });
      
      printContent += `</body></html>`;
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
    
    function sendWhatsAppMessage() {
      const selectedDate = driverRidesDate.value || new Date().toISOString().slice(0,10);
      const selectedDriverId = driverRidesDriverSelect.value;
      
      // Require driver selection
      if (!selectedDriverId) {
        showToast('Please select a driver first', 'info');
        return;
      }
      
      const selectedDriver = drivers.find(d => d.id == selectedDriverId);
      if (!selectedDriver) {
        showToast('Driver not found', 'error');
        return;
      }
      
      if (!selectedDriver.phone) {
        showToast('Driver phone number not available', 'error');
        return;
      }
      
      // Filter bookings for selected driver and date
      const dayBookings = bookings.filter(b => 
        b.date === selectedDate && 
        b.status !== 'cancelled' && 
        b.driverId == selectedDriverId
      );
      
      if (dayBookings.length === 0) {
        showToast('No rides found for this driver on this date', 'info');
        return;
      }
      
      // Sort by time
      dayBookings.sort((a, b) => a.time.localeCompare(b.time));
      
      // Compile message
      let message = `*Daily Rides - ${selectedDate}*\n\n`;
      message += `*Driver:* ${selectedDriver.name}\n\n`;
      
      dayBookings.forEach(b => {
        message += `*${b.time}*\n`;
        message += `📍 ${b.pickup} → ${b.dropoff}\n`;
        message += `👤 ${b.name} (${b.phone})\n`;
        if (b.reservationNumber) message += `🔖 Reservation: ${b.reservationNumber}\n`;
        if (b.flightNumber) message += `✈️ Flight: ${b.flightNumber}\n`;
        if (b.notes) message += `📝 Notes: ${b.notes}\n`;
        message += `\n`;
      });
      
      // Format phone number (remove all non-digits, ensure it starts with country code)
      let phoneNumber = selectedDriver.phone.replace(/\D/g, '');
      // If doesn't start with +, assume it needs country code (Albania +355)
      if (!phoneNumber.startsWith('355') && phoneNumber.length < 12) {
        phoneNumber = '355' + phoneNumber;
      }
      
      const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
    }
    
    if (driverRidesDate) {
      driverRidesDate.value = new Date().toISOString().slice(0,10);
      driverRidesDate.addEventListener('change', () => {
        if (loadDriverRidesFn) loadDriverRidesFn();
      });
    }
    if (driverRidesDriverSelect) {
      driverRidesDriverSelect.addEventListener('change', () => {
        if (loadDriverRidesFn) loadDriverRidesFn();
      });
    }
    if (printDriverBtn) {
      printDriverBtn.addEventListener('click', printDriverRides);
    }
    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', sendWhatsAppMessage);
    }
    
    // Make populateDriverRidesSelect globally accessible
    window.populateDriverRidesSelect = populateDriverRidesSelect;
    
    if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', saveSettings);
    if (saveTelegramSettingsBtn) saveTelegramSettingsBtn.addEventListener('click', saveTelegramSettings);
    if (saveCapacitySettingsBtn) saveCapacitySettingsBtn.addEventListener('click', saveCapacitySettings);
    
    // Site banner upload handlers
    const siteBannerFileEl = document.getElementById('siteBannerFile');
    const saveSiteBannerBtn = document.getElementById('saveSiteBannerBtn');
    const siteBannerMsgEl = document.getElementById('siteBannerMsg');
    const siteBannerPreviewEl = document.getElementById('siteBannerPreview');
    const siteBannerPreviewImgEl = document.getElementById('siteBannerPreviewImg');
    const siteBannerCurrentUrlEl = document.getElementById('siteBannerCurrentUrl');
    const siteBannerCurrentLinkEl = document.getElementById('siteBannerCurrentLink');
    
    // Preview banner before upload
    if (siteBannerFileEl) {
      siteBannerFileEl.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            siteBannerPreviewImgEl.src = event.target.result;
            siteBannerPreviewEl.style.display = 'block';
          };
          reader.readAsDataURL(file);
        } else {
          siteBannerPreviewEl.style.display = 'none';
        }
      });
    }
    
    // Upload banner
    if (saveSiteBannerBtn) {
      saveSiteBannerBtn.addEventListener('click', async () => {
        try {
          if (!siteBannerFileEl || !siteBannerFileEl.files || !siteBannerFileEl.files[0]) {
            showToast('Please select an image file first', 'error');
            return;
          }
          
          if (siteBannerMsgEl) siteBannerMsgEl.textContent = '';
          saveSiteBannerBtn.disabled = true;
          saveSiteBannerBtn.textContent = 'Uploading...';
          
          const formData = new FormData();
          formData.append('banner', siteBannerFileEl.files[0]);
          
          const res = await fetch('/api/admin/settings/banner', {
            method: 'POST',
            headers: { 'X-Admin-Token': ADMIN_TOKEN || '' },
            body: formData
          });
          
          const data = await res.json().catch(() => ({}));
          
          if (!res.ok || !data.ok) {
            throw new Error(data.error || 'Upload failed');
          }
          
          showToast('Banner uploaded successfully', 'success');
          if (siteBannerMsgEl) siteBannerMsgEl.textContent = 'Banner uploaded ✓';
          
          // Update current banner display
          if (data.bannerUrl) {
            siteBannerCurrentUrlEl.textContent = data.bannerUrl;
            siteBannerCurrentLinkEl.href = data.bannerUrl;
            siteBannerCurrentLinkEl.style.display = 'inline-block';
            // Update preview to show uploaded image
            siteBannerPreviewImgEl.src = data.bannerUrl;
            siteBannerPreviewEl.style.display = 'block';
          }
          
          // Clear file input
          siteBannerFileEl.value = '';
          
          // Reload settings to get updated banner URL
          await loadSettings();
        } catch (e) {
          showToast(e.message || 'Failed to upload banner', 'error');
          if (siteBannerMsgEl) siteBannerMsgEl.textContent = e.message || 'Upload failed';
        } finally {
          saveSiteBannerBtn.disabled = false;
          saveSiteBannerBtn.textContent = 'Upload Banner';
        }
      });
    }
    
    // Super Admin tab
    if (tabSuperAdminBtn) tabSuperAdminBtn.addEventListener('click', () => activateTab('superadmin'));
    
    // Super Admin settings
    // Super admin bot token is now in env, removed from UI
    const superAdminChatIdEl = document.getElementById('superAdminChatId');
    const saveSuperAdminSettingsBtn = document.getElementById('saveSuperAdminSettingsBtn');
    const testSuperAdminBotBtn = document.getElementById('testSuperAdminBotBtn');
    const superAdminSettingsMsgEl = document.getElementById('superAdminSettingsMsg');
    const refreshHealthBtn = document.getElementById('refreshHealthBtn');
    // Super admin password is now in env, removed from UI
    
    if (saveSuperAdminSettingsBtn) saveSuperAdminSettingsBtn.addEventListener('click', saveSuperAdminSettings);
    if (testSuperAdminBotBtn) testSuperAdminBotBtn.addEventListener('click', testSuperAdminBot);
    if (refreshHealthBtn) refreshHealthBtn.addEventListener('click', refreshHealthStatus);
    // Super admin password save removed (now in env)
    
    // Database clear handlers
    const clearDbRequestBtn = document.getElementById('clearDbRequestBtn');
    const clearDbVerifyBtn = document.getElementById('clearDbVerifyBtn');
    const clearDb2FASection = document.getElementById('clearDb2FASection');
    const clearDb2FACode = document.getElementById('clearDb2FACode');
    const clearDbMsg = document.getElementById('clearDbMsg');
    let clearDbSessionId = null;
    
    if (clearDbRequestBtn) {
      clearDbRequestBtn.addEventListener('click', async () => {
        try {
          if (!confirm('⚠️ WARNING: This will delete ALL data from the database!\n\nThis includes:\n- All bookings\n- All drivers (will be re-seeded)\n- All hotels\n- All settings\n\nThis action requires 2FA verification. Continue?')) {
            return;
          }
          
          clearDbRequestBtn.disabled = true;
          if (clearDbMsg) clearDbMsg.textContent = 'Requesting verification code...';
          
          const res = await fetch('/api/admin/database/clear-request', {
            method: 'POST',
            headers: adminHeaders()
          });
          
          const data = await res.json().catch(() => ({}));
          
          if (!res.ok || !data.ok) {
            throw new Error(data.error || 'Failed to request verification code');
          }
          
          if (data.requires2FA) {
            clearDbSessionId = data.sessionId;
            if (clearDb2FASection) clearDb2FASection.style.display = '';
            if (clearDbRequestBtn) clearDbRequestBtn.style.display = 'none';
            if (clearDbVerifyBtn) clearDbVerifyBtn.style.display = 'inline-block';
            if (clearDb2FACode) clearDb2FACode.focus();
            if (clearDbMsg) clearDbMsg.textContent = 'Verification code sent to Telegram. Enter the code below.';
            showToast('Verification code sent to Telegram', 'info');
          }
        } catch (e) {
          showToast(e.message || 'Failed to request verification', 'error');
          if (clearDbMsg) clearDbMsg.textContent = e.message || 'Failed to request verification';
        } finally {
          if (clearDbRequestBtn) clearDbRequestBtn.disabled = false;
        }
      });
    }
    
    if (clearDbVerifyBtn) {
      clearDbVerifyBtn.addEventListener('click', async () => {
        try {
          const code = clearDb2FACode?.value.trim() || '';
          
          if (!code || code.length !== 6) {
            showToast('Please enter a valid 6-digit code', 'error');
            return;
          }
          
          if (!clearDbSessionId) {
            showToast('Session expired. Please request a new code.', 'error');
            return;
          }
          
          if (!confirm('⚠️ FINAL WARNING: This will PERMANENTLY DELETE ALL DATA!\n\nAre you absolutely sure?')) {
            return;
          }
          
          clearDbVerifyBtn.disabled = true;
          if (clearDbMsg) clearDbMsg.textContent = 'Clearing database...';
          
          const res = await fetch('/api/admin/database/clear-verify', {
            method: 'POST',
            headers: adminHeaders(),
            body: JSON.stringify({ sessionId: clearDbSessionId, code })
          });
          
          const data = await res.json().catch(() => ({}));
          
          if (!res.ok || !data.ok) {
            throw new Error(data.error || 'Failed to clear database');
          }
          
          showToast('Database cleared successfully', 'success');
          if (clearDbMsg) clearDbMsg.textContent = 'Database cleared successfully. Refreshing...';
          
          // Reset UI
          if (clearDb2FASection) clearDb2FASection.style.display = 'none';
          if (clearDb2FACode) clearDb2FACode.value = '';
          if (clearDbRequestBtn) clearDbRequestBtn.style.display = 'inline-block';
          if (clearDbVerifyBtn) clearDbVerifyBtn.style.display = 'none';
          clearDbSessionId = null;
          
          // Refresh all data
          setTimeout(async () => {
            await refresh();
            await loadDrivers();
            await loadHotels();
            await loadSettings();
            await loadSuperAdminSettings();
            showToast('All data refreshed', 'success');
          }, 1000);
        } catch (e) {
          showToast(e.message || 'Failed to clear database', 'error');
          if (clearDbMsg) clearDbMsg.textContent = e.message || 'Failed to clear database';
        } finally {
          if (clearDbVerifyBtn) clearDbVerifyBtn.disabled = false;
        }
      });
    }
    
    // Allow Enter key to submit 2FA code
    if (clearDb2FACode) {
      clearDb2FACode.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && clearDbVerifyBtn) {
          clearDbVerifyBtn.click();
        }
      });
    }
    
    async function loadSuperAdminSettings() {
      try {
        const res = await fetch('/api/admin/superadmin', { headers: adminHeaders() });
        if (res.status === 401) { redirectToLogin(); return; }
        const data = await res.json().catch(() => ({}));
        // Bot token is now in env, only load chat ID
        if (superAdminChatIdEl) superAdminChatIdEl.value = data?.settings?.chatId || '';
      } catch (e) {
        console.warn('Failed to load superadmin settings', e);
      }
    }
    
    async function saveSuperAdminSettings() {
      try {
        if (!superAdminChatIdEl) return;
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = '';
        const chatId = superAdminChatIdEl.value.trim();
        const res = await fetch('/api/admin/superadmin', {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({ chatId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
        showToast('Super Admin settings saved', 'success');
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = 'Saved ✓';
      } catch (e) {
        showToast(e.message || 'Failed to save superadmin settings', 'error');
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = e.message || 'Failed to save';
      }
    }
    
    async function testSuperAdminBot() {
      try {
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = 'Testing...';
        const res = await fetch('/api/admin/superadmin/test', {
          method: 'POST',
          headers: adminHeaders()
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Test failed');
        showToast('Test message sent successfully!', 'success');
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = 'Test sent ✓';
      } catch (e) {
        showToast(e.message || 'Failed to send test message', 'error');
        if (superAdminSettingsMsgEl) superAdminSettingsMsgEl.textContent = e.message || 'Test failed';
      }
    }
    
    async function refreshHealthStatus() {
      try {
        const res = await fetch('/api/admin/health', { headers: adminHeaders() });
        if (res.status === 401) { redirectToLogin(); return; }
        const data = await res.json().catch(() => ({}));
        const healthIndicator = document.getElementById('healthIndicator');
        const healthStatusText = document.getElementById('healthStatusText');
        const healthUptime = document.getElementById('healthUptime');
        const healthLastCheck = document.getElementById('healthLastCheck');
        const healthFailedLogins = document.getElementById('healthFailedLogins');
        
        if (data.ok) {
          if (healthIndicator) {
            healthIndicator.style.background = data.healthy ? 'var(--accent)' : 'var(--danger)';
          }
          if (healthStatusText) {
            healthStatusText.textContent = data.healthy ? 'Healthy' : 'Issues Detected';
          }
          if (healthUptime) {
            const hours = Math.floor(data.uptime / 3600);
            const minutes = Math.floor((data.uptime % 3600) / 60);
            healthUptime.textContent = `${hours}h ${minutes}m`;
          }
          if (healthLastCheck) {
            healthLastCheck.textContent = new Date().toLocaleTimeString();
          }
          if (healthFailedLogins) {
            healthFailedLogins.textContent = data.failedLogins || 0;
          }
        }
      } catch (e) {
        console.warn('Failed to load health status', e);
      }
    }
    
    // Super admin password save removed (now only in env)

    saveTokenBtn.addEventListener('click', () => {
      ADMIN_TOKEN = tokenEl.value.trim();
      if (!ADMIN_TOKEN) { alert('Enter a token'); return; }
      localStorage.setItem('ADMIN_TOKEN', ADMIN_TOKEN);
      refresh();
    });

    await loadDrivers();
    populateDriverFilter();
    await loadHotels();
    await refresh();
    updateTranslations();
  }

  function currentWeekRange() {
    const now = new Date();
    const day = (now.getDay() + 6) % 7; // Mon=0
    const mon = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    mon.setUTCDate(mon.getUTCDate() - day);
    const sun = new Date(mon);
    sun.setUTCDate(sun.getUTCDate() + 6);
    return { start: isoDate(mon), end: isoDate(sun) };
  }

  function currentMonthRange() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    // First day of current month
    const firstDay = new Date(Date.UTC(year, month, 1));
    // Last day of current month
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    return { start: isoDate(firstDay), end: isoDate(lastDay) };
  }

  function isoDate(d){ return new Date(d).toISOString().slice(0,10); }
  function parseISODate(str){ return new Date(str+'T00:00:00Z'); }

  async function loadDrivers() {
    try {
      const res = await fetch('/api/admin/drivers?activeOnly=true', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) throw new Error('Drivers fetch failed');
      const data = await res.json();
      drivers = data.drivers || [];
    } catch (e) {
      console.warn(e);
      drivers = [];
    }
  }

  // Drivers admin (full list)
  async function loadDriversAdmin(){
    if (!driversListEl) return;
    driversListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">Loading drivers…</div>';
    try{
      const res = await fetch('/api/admin/drivers?activeOnly=false', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) throw new Error('Failed to load drivers');
      const data = await res.json();
      const list = data.drivers || [];
      renderDriversList(list);
      // also refresh in-memory active drivers list for filters
      await loadDrivers();
      populateDriverFilter();
    }catch(e){
      driversListEl.innerHTML = '<div style="color:var(--danger)">Failed to load drivers</div>';
    }
    if (addDriverBtn) {
      addDriverBtn.onclick = async ()=>{
        try{
          const name = (newDriverNameEl?.value||'').trim();
          const phone = (newDriverPhoneEl?.value||'').trim();
          const carPlate = (newDriverPlateEl?.value||'').trim();
          const car = (newDriverCarEl?.value||'').trim();
          if (!name) { driversMsgEl.textContent = 'Enter a name.'; return; }
          addDriverBtn.disabled = true;
          driversMsgEl.textContent = '';
          const res = await fetch('/api/admin/drivers', {
            method: 'POST',
            headers: adminHeaders(),
            body: JSON.stringify({ name, phone: phone||undefined, carPlate: carPlate||undefined, car: car||undefined })
          });
          const data = await res.json().catch(()=>({}));
          if (!res.ok || !data.ok) throw new Error(data.error || 'Create failed');
          newDriverNameEl.value = newDriverPhoneEl.value = newDriverPlateEl.value = newDriverCarEl.value = '';
          driversMsgEl.textContent = 'Driver created ✓';
          showToast('Driver created', 'success');
          await loadDriversAdmin();
        }catch(e){
          driversMsgEl.textContent = e.message || 'Create failed';
          showToast(e.message || 'Create failed', 'error');
        }finally{
          addDriverBtn.disabled = false;
        }
      };
    }
  }

  function renderDriversList(list){
    if (!list || list.length === 0){
      driversListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">No drivers yet.</div>';
      return;
    }
    const rows = list.map(d => {
      const id = d.id;
      return `<div class="card" style="padding:10px; margin:8px 0; display:grid; grid-template-columns: 1.2fr 1fr 1fr 1fr auto; gap:8px; align-items:end">
        <div>
          <label>Name<input data-k="name" data-id="${id}" value="${escapeHtml(d.name||'')}" /></label>
        </div>
        <div>
          <label>Phone<input data-k="phone" data-id="${id}" value="${escapeHtml(d.phone||'')}" /></label>
        </div>
        <div>
          <label>Car plate<input data-k="carPlate" data-id="${id}" value="${escapeHtml(d.carPlate||'')}" /></label>
        </div>
        <div>
          <label>Car<input data-k="car" data-id="${id}" value="${escapeHtml(d.car||'')}" /></label>
        </div>
        <div>
          <label>Active<select data-k="active" data-id="${id}"><option value="1" ${d.active? 'selected':''}>Active</option><option value="0" ${!d.active? 'selected':''}>Inactive</option></select></label>
        </div>
        <div style="grid-column:1 / -1; display:flex; gap:8px; align-items:center; flex-wrap:wrap">
          <button data-action="save" data-id="${id}">Save</button>
          <button class="btn btn-ghost" data-action="delete" data-id="${id}">Delete</button>
          <span class="status" id="driverStatus-${id}"></span>
        </div>
      </div>`;
    }).join('');
    driversListEl.innerHTML = rows;

    driversListEl.querySelectorAll('button[data-action="save"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await saveDriverRow(id, btn);
      });
    });
    
    driversListEl.querySelectorAll('button[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('Are you sure you want to delete this driver? This cannot be undone.')) return;
        try {
          btn.disabled = true;
          const res = await fetch(`/api/admin/drivers/${id}`, { 
            method: 'DELETE',
            headers: adminHeaders()
          });
          if (res.status === 401) { redirectToLogin(); return; }
          const data = await res.json().catch(()=>({}));
          if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed');
          showToast('Driver deleted successfully', 'success');
          await loadDriversAdmin();
          await loadDrivers();
          populateDriverFilter();
        } catch(e) {
          showToast(e.message || 'Failed to delete driver', 'error');
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  async function saveDriverRow(id, btn){
    try{
      if (btn) btn.disabled = true;
      const getVal = (k) => {
        const el = driversListEl.querySelector(`[data-k="${k}"][data-id="${id}"]`);
        if (!el) return undefined;
        if (k === 'active') return Number(el.value);
        return el.value.trim();
      };
      const body = {
        name: getVal('name'),
        phone: getVal('phone'),
        carPlate: getVal('carPlate'),
        car: getVal('car'),
        active: getVal('active'),
      };
      const res = await fetch(`/api/admin/drivers/${id}`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Driver saved', 'success');
      await loadDriversAdmin();
      await loadDrivers();
      populateDriverFilter();
    }catch(e){
      showToast(e.message || 'Save failed', 'error');
    }finally{
      if (btn) btn.disabled = false;
    }
  }

  async function markBookingComplete(bookingId) {
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ status: 'completed' })
      });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) throw new Error('Update failed');
      showToast('Marked as completed', 'success');
      await refresh();
    } catch(e) {
      showToast(e.message || 'Failed to update', 'error');
    }
  }

  async function refresh(){
    try{
      calEl.innerHTML = `<div style="padding:16px; color:var(--muted)">Loading…</div>`;
      await loadDrivers();
      const from = fromEl.value;
      const to = toEl.value || from;
      const res = await fetch(`/api/admin/bookings?from=${from}&to=${to}`, { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to load bookings');
      }
      const data = await res.json();
      bookings = data.bookings || [];
      renderCalendar(from, to, bookings);
        // If in driver view, refresh it
        if (currentView === 'driver' && loadDriverRidesFn) {
          loadDriverRidesFn();
        }
    }catch(e){
      console.error(e);
      calEl.innerHTML = `<div style="padding:12px;color:var(--danger)">Failed to load. Check ADMIN_TOKEN.</div>`;
      showToast(e.message || 'Failed to load', 'error');
    }
  }

  function adminHeaders(){
    return {
      'Content-Type': 'application/json',
      'X-Admin-Token': ADMIN_TOKEN || ''
    };
  }

  function redirectToLogin(){
    try { localStorage.removeItem('ADMIN_TOKEN'); } catch {}
    ADMIN_TOKEN = '';
    showLoginScreen();
  }

  // Settings API helpers (admin)
  async function loadSettings(){
    try{
      if (!defaultPriceLabelEl) return;
      const res = await fetch('/api/admin/settings', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      const data = await res.json().catch(()=>({}));
      const price = data?.settings?.priceLabel || '';
      defaultPriceLabelEl.value = price;
      
      // Load Telegram settings (only chat ID, token is in env)
      if (telegramChatIdEl) {
        telegramChatIdEl.value = data?.settings?.telegramChatId || '';
      }
      
      // Load Capacity settings
      if (maxPerSlotEl) {
        maxPerSlotEl.value = data?.settings?.maxPerSlot || '8';
      }
      if (maxPer3HoursEl) {
        maxPer3HoursEl.value = data?.settings?.maxPer3Hours || '';
      }
      
      // Load Site Banner settings
      const siteBannerCurrentUrlEl = document.getElementById('siteBannerCurrentUrl');
      const siteBannerCurrentLinkEl = document.getElementById('siteBannerCurrentLink');
      const siteBannerUrl = data?.settings?.siteBannerUrl || '';
      if (siteBannerCurrentUrlEl) {
        siteBannerCurrentUrlEl.textContent = siteBannerUrl || 'None (using default)';
      }
      if (siteBannerCurrentLinkEl) {
        if (siteBannerUrl) {
          siteBannerCurrentLinkEl.href = siteBannerUrl;
          siteBannerCurrentLinkEl.style.display = 'inline-block';
        } else {
          siteBannerCurrentLinkEl.style.display = 'none';
        }
      }
    }catch(e){
      console.warn('Failed to load settings', e);
      if (settingsMsgEl) settingsMsgEl.textContent = 'Failed to load settings';
    }
  }

  async function saveSettings(){
    try{
      if (!defaultPriceLabelEl) return;
      if (settingsMsgEl) settingsMsgEl.textContent = '';
      const priceLabel = defaultPriceLabelEl.value.trim();
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ priceLabel })
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Settings saved', 'success');
    }catch(e){
      showToast(e.message || 'Failed to save settings', 'error');
      if (settingsMsgEl) settingsMsgEl.textContent = e.message || 'Failed to save settings';
    }
  }

  async function saveTelegramSettings(){
    try{
      if (!telegramChatIdEl) return;
      if (telegramSettingsMsgEl) telegramSettingsMsgEl.textContent = '';
      const telegramChatId = telegramChatIdEl.value.trim();
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ telegramChatId })
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Telegram settings saved', 'success');
      if (telegramSettingsMsgEl) telegramSettingsMsgEl.textContent = 'Saved ✓';
    }catch(e){
      showToast(e.message || 'Failed to save Telegram settings', 'error');
      if (telegramSettingsMsgEl) telegramSettingsMsgEl.textContent = e.message || 'Failed to save';
    }
  }

  async function saveCapacitySettings(){
    try{
      if (!maxPerSlotEl) return;
      if (capacitySettingsMsgEl) capacitySettingsMsgEl.textContent = '';
      const maxPerSlot = maxPerSlotEl.value.trim();
      const maxPer3Hours = maxPer3HoursEl.value.trim();
      
      if (!maxPerSlot || parseInt(maxPerSlot, 10) < 1) {
        throw new Error('Max per slot must be at least 1');
      }
      
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ maxPerSlot, maxPer3Hours })
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
      showToast('Capacity settings saved', 'success');
      if (capacitySettingsMsgEl) capacitySettingsMsgEl.textContent = 'Saved ✓';
    }catch(e){
      showToast(e.message || 'Failed to save capacity settings', 'error');
      if (capacitySettingsMsgEl) capacitySettingsMsgEl.textContent = e.message || 'Failed to save';
    }
  }

  function renderCalendar(from, to, items, targetEl = calEl){
    if (!targetEl) return;

    // For past rides view, don't apply filters
    const isPastView = targetEl.id === 'pastRidesCalendar';
    
    // Filter items according to UI filters (only for main calendar)
    let filtered = items.slice();
    if (!isPastView) {
      if (ui.status !== 'all') filtered = filtered.filter(b => b.status === ui.status);
      if (ui.unassignedOnly) filtered = filtered.filter(b => !b.driverId);
      if (ui.driver && ui.driver !== 'all' && ui.driver !== 'unassigned') {
        const drvId = Number(ui.driver);
        filtered = filtered.filter(b => b.driverId === drvId);
      } else if (ui.driver === 'unassigned') {
        filtered = filtered.filter(b => !b.driverId);
      }
    }

    // Determine days between from..to inclusive
    const start = parseISODate(from);
    const end = parseISODate(to);
    const days = [];
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate()+1)){
      days.push(new Date(d));
    }

    // Day boxes with header row
    const today = new Date();
    const todayStr = today.toISOString().slice(0,10);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    // Build header row
    const headerRow = `<div class="ac-hdr">${dayNames.map(d => `<div>${d}</div>`).join('')}</div>`;

    // Build day cells
    const dayCols = days.map((d, idx) => {
      const dateStr = d.toISOString().slice(0,10);
      const dayNum = d.getUTCDate();
      const isToday = dateStr === todayStr;
      const isWeekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;

      return `<div class="ac-day ${isToday ? 'today' : ''} ${isWeekend ? 'wkend' : ''}" data-date="${dateStr}">
        <div class="ac-dhead"><span class="ac-dnum">${dayNum}</span></div>
      </div>`;
    });

    // Build grid with header
    targetEl.innerHTML = headerRow + `<div class="ac-days">${dayCols.join('')}</div>`;

    if (isPastView && items.length === 0) {
      targetEl.innerHTML = '<div style="padding:16px;color:var(--muted)">No completed rides in the last 30 days.</div>';
      return;
    }

    // Place bookings inside boxes
    const dayColsEls = Array.from(targetEl.querySelectorAll('.ac-day'));
    const bookingsByDay = new Map();

    for (const bk of filtered){
      const dayIdx = dayIndex(days, bk.date);
      if (dayIdx === -1) continue;
      if (!bookingsByDay.has(dayIdx)) {
        bookingsByDay.set(dayIdx, []);
      }
      bookingsByDay.get(dayIdx).push(bk);
    }

    let placed = 0;
    for (const [dayIdx, dayBookings] of bookingsByDay.entries()){
      const col = dayColsEls[dayIdx];
      if (!col) continue;

      dayBookings.sort((a, b) => a.time.localeCompare(b.time));

      const fragment = document.createDocumentFragment();
      dayBookings.forEach((bk) => {
      const el = document.createElement('div');

      // Determine color class based on status
      // Red: no driver (unassigned)
      // Orange: has driver but no reservation (needs confirmation)
      // Green: has driver and reservation (ready)
      let statusClass = '';
      if (bk.status === 'cancelled') {
        statusClass = 'cxl';
      } else if (bk.status === 'completed') {
        statusClass = 'done';
      } else {
        const hasDriver = !!bk.driverId;
        const isConfirmed = !!bk.reservationNumber;

        if (!hasDriver) {
          statusClass = 'red'; // Unassigned - needs driver
        } else if (!isConfirmed) {
          statusClass = 'orange'; // Has driver but needs confirmation
        } else {
          statusClass = 'green'; // Ready - has driver and confirmation
        }
      }
      el.className = `ac-bk ${statusClass}`;
      el.title = `${bk.time} ${bk.pickup} → ${bk.dropoff}${bk.driverName ? ` - ${bk.driverName}` : ''}`;
      el.innerHTML = `<b>${bk.time}</b> ${escapeHtml(bk.pickup)}${bk.dropoff ? ` → ${escapeHtml(bk.dropoff)}` : ''}`;
      el.setAttribute('data-booking-id', bk.id);
      fragment.appendChild(el);
      placed++;
      });
      col.appendChild(fragment);
    }

    // Use event delegation for booking clicks
    if (!targetEl.hasAttribute('data-delegated')) {
      targetEl.setAttribute('data-delegated', 'true');
      targetEl.addEventListener('click', (e) => {
        const bookingEl = e.target.closest('.ac-bk');
        if (bookingEl && bookingEl.hasAttribute('data-booking-id')) {
          const bookingId = parseInt(bookingEl.getAttribute('data-booking-id'), 10);
          const booking = filtered.find(b => b.id === bookingId);
          if (booking) openModal(booking);
        }
      });
    }

    // Calculate and display summary stats
    const totalBookings = filtered.length;
    const totalRevenue = filtered.reduce((sum, b) => sum + (parseFloat(b.price) || 0), 0);
    const unassignedCount = filtered.filter(b => !b.driverId).length;
    const unconfirmedCount = filtered.filter(b => !b.reservationNumber).length;
    const confirmedCount = filtered.filter(b => b.reservationNumber).length;
    const withDriverCount = filtered.filter(b => b.driverId).length;

    // Update summary container
    const summaryEl = document.getElementById('calendarSummary');
    const t = translations[currentLang];
    if (summaryEl && t) {
      summaryEl.innerHTML = `
        <div class="summary-item">
          <span class="summary-label">${t.calendar.summary.total}</span>
          <span class="summary-value">${totalBookings}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">${t.calendar.summary.revenue}</span>
          <span class="summary-value revenue">€${totalRevenue.toFixed(2)}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">${t.calendar.summary.confirmed}</span>
          <span class="summary-value confirmed">${confirmedCount}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">${t.calendar.summary.assigned}</span>
          <span class="summary-value assigned">${withDriverCount}</span>
        </div>
        <div class="summary-item ${unassignedCount > 0 ? 'needs-driver' : ''}">
          <span class="summary-label">${t.calendar.summary.unassigned}</span>
          <span class="summary-value">${unassignedCount}</span>
        </div>
        <div class="summary-item ${unconfirmedCount > 0 ? 'needs-confirmation' : ''}">
          <span class="summary-label">${t.calendar.summary.unconfirmed}</span>
          <span class="summary-value">${unconfirmedCount}</span>
        </div>`;
    }

    if (placed === 0) {
      const message = isPastView
        ? t?.pastRides?.noRides || "No completed rides in the selected date range."
        : t?.messages?.noData || "No bookings match the current filters.";
      targetEl.innerHTML += `<div style="grid-column:1 / -1; padding:16px; color:var(--muted)">${message}</div>`;
    }
  }

  function weekday(d){
    return ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][(d.getUTCDay()+6)%7];
  }

  function dayIndex(days, dateStr){
    return days.findIndex(d => d.toISOString().slice(0,10) === dateStr);
  }

  function computePos(hhmm){
    const [h, m] = hhmm.split(':').map(Number);
    const H_START = ui.hStart, H_END = ui.hEnd;
    const hourPx = ui.hourPx;
    if (h < H_START || h >= H_END) return null;
    const startOffsetH = Math.max(0, h - H_START) + (m/60);
    const top = startOffsetH * hourPx;
    const height = Math.max(32, (slotMinutes/60) * hourPx - 4);
    return { top, height };
  }

  function escapeHtml(s){
    return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
  }

  function showToast(message, type='info'){
    if (!toastsEl) return alert(message);
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.borderColor = type==='error' ? 'var(--danger)' : (type==='success' ? '#174e36' : 'var(--border)');
    el.style.background = type==='error' ? '#1a0f11' : (type==='success' ? '#0f2119' : '#0b0e14');
    el.textContent = message;
    toastsEl.appendChild(el);
    setTimeout(()=>{ el.remove(); }, 3500);
  }

  function getFilteredBookings(){
    // Apply same logic as renderCalendar filtering
    let filtered = bookings.slice();
    if (ui.status !== 'all') filtered = filtered.filter(b => b.status === ui.status);
    if (ui.unassignedOnly) filtered = filtered.filter(b => !b.driverId);
    if (ui.driver && ui.driver !== 'all' && ui.driver !== 'unassigned') {
      const drvId = Number(ui.driver);
      filtered = filtered.filter(b => b.driverId === drvId);
    } else if (ui.driver === 'unassigned') {
      filtered = filtered.filter(b => !b.driverId);
    }
    return filtered;
  }

  function exportCSV(){
    const rows = getFilteredBookings();
    if (!rows.length) { showToast('Nothing to export for current filters', 'info'); return; }
    const headers = ['id','orderId','date','time','status','pickup','dropoff','name','phone','driverId','driverName','reservationNumber'];
    const lines = [headers.join(',')];
    for (const b of rows){
      const vals = headers.map(h => {
        const v = b[h] == null ? '' : String(b[h]);
        return '"' + v.replace(/"/g, '""') + '"';
      });
      lines.push(vals.join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const from = fromEl.value, to = toEl.value || from;
    a.download = `bookings_${from}_to_${to}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function populateDriverFilter(){
    if (!driverFilterEl) return;
    const current = ui.driver;
    driverFilterEl.innerHTML = '<option value="all">Any driver</option><option value="unassigned">Unassigned</option>' +
      drivers.map(d => `<option value="${d.id}">${escapeHtml(d.name)}${d.phone?` (${escapeHtml(d.phone)})`:''}</option>`).join('');
    driverFilterEl.value = current;
    // Also populate driver rides select
    if (typeof window.populateDriverRidesSelect === 'function') {
      window.populateDriverRidesSelect();
    }
  }

  // Driver Rides Tab - Enhanced version
  function loadDriverRidesTab() {
    // Set default date range (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    if (driverRidesFromDate) {
      driverRidesFromDate.value = thirtyDaysAgo.toISOString().slice(0, 10);
    }
    if (driverRidesToDate) {
      driverRidesToDate.value = today.toISOString().slice(0, 10);
    }
    
    // Populate driver dropdown
    populateDriverRidesDropdown();
    
    // Load rides
    refreshDriverRidesList();
  }
  
  function populateDriverRidesDropdown() {
    if (!driverRidesDriverSelect) return;
    const current = driverRidesDriverSelect.value;
    driverRidesDriverSelect.innerHTML = '<option value="">All Drivers</option>' +
      drivers.map(d => `<option value="${d.id}">${escapeHtml(d.name)}${d.phone?` (${escapeHtml(d.phone)})`:''}</option>`).join('');
    driverRidesDriverSelect.value = current;
  }
  
  async function refreshDriverRidesList() {
    if (!driverRidesList) return;
    
    const fromDate = driverRidesFromDate ? driverRidesFromDate.value : '';
    const toDate = driverRidesToDate ? driverRidesToDate.value : '';
    const driverId = driverRidesDriverSelect ? driverRidesDriverSelect.value : '';
    const statusFilter = driverRidesStatusFilter ? driverRidesStatusFilter.value : 'all';
    
    driverRidesList.innerHTML = '<div style="padding:24px; text-align:center; color:var(--muted)">Loading rides…</div>';
    
    try {
      // Build query params
      const params = new URLSearchParams();
      if (fromDate) params.append('from', fromDate);
      if (toDate) params.append('to', toDate);
      if (driverId) params.append('driverId', driverId);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      
      const res = await fetch(`/api/admin/bookings?${params.toString()}`, { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      const data = await res.json();
      const rides = data.bookings || [];
      
      renderDriverRidesList(rides, driverId);
    } catch (e) {
      driverRidesList.innerHTML = '<div style="padding:24px; text-align:center; color:var(--danger)">Failed to load rides</div>';
    }
  }
  
  function renderDriverRidesList(rides, selectedDriverId) {
    if (!rides.length) {
      driverRidesList.innerHTML = '<div style="padding:24px; text-align:center; color:var(--muted)">No rides found matching your criteria.</div>';
      updateDriverRidesStats(0, 0, 0, 0);
      return;
    }
    
    // Calculate stats
    const total = rides.length;
    const completed = rides.filter(r => r.status === 'completed').length;
    const pending = rides.filter(r => r.status === 'booked').length;
    const revenue = rides.reduce((sum, r) => sum + (parseFloat(r.price) || 0), 0);
    
    updateDriverRidesStats(total, completed, pending, revenue);
    
    // Group by driver if showing all drivers
    if (!selectedDriverId) {
      const byDriver = {};
      rides.forEach(r => {
        const key = r.driverId || 'unassigned';
        if (!byDriver[key]) byDriver[key] = { driver: null, rides: [] };
        byDriver[key].rides.push(r);
        if (r.driverId && !byDriver[key].driver) {
          const driver = drivers.find(d => d.id == r.driverId);
          byDriver[key].driver = driver;
        }
      });
      
      let html = '';
      Object.entries(byDriver).forEach(([driverId, data]) => {
        const driverName = data.driver ? data.driver.name : 'Unassigned';
        html += `
          <div class="driver-rides-group">
            <h3 style="margin: 16px 0 8px; color: var(--primary);">${escapeHtml(driverName)} (${data.rides.length} rides)</h3>
            ${renderRidesTable(data.rides)}
          </div>
        `;
      });
      driverRidesList.innerHTML = html;
    } else {
      driverRidesList.innerHTML = renderRidesTable(rides);
    }
  }
  
  function renderRidesTable(rides) {
    return `
      <table class="rides-table" style="width:100%; border-collapse:collapse;">
        <thead>
          <tr style="background:var(--bg-secondary);">
            <th style="padding:8px; text-align:left;">Date</th>
            <th style="padding:8px; text-align:left;">Time</th>
            <th style="padding:8px; text-align:left;">Passenger</th>
            <th style="padding:8px; text-align:left;">Route</th>
            <th style="padding:8px; text-align:left;">Status</th>
            <th style="padding:8px; text-align:right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${rides.map(r => `
            <tr style="border-bottom:1px solid var(--border);">
              <td style="padding:8px;">${escapeHtml(r.date || '-')}</td>
              <td style="padding:8px;">${escapeHtml(r.time || '-')}</td>
              <td style="padding:8px;">
                <div>${escapeHtml(r.name || '-')}</div>
                <div style="font-size:12px; color:var(--muted);">${escapeHtml(r.phone || '')}</div>
              </td>
              <td style="padding:8px;">
                <div>${escapeHtml(r.pickup || '-')}</div>
                <div style="font-size:12px; color:var(--muted);">→ ${escapeHtml(r.dropoff || '-')}</div>
              </td>
              <td style="padding:8px;">
                <span class="status-badge status-${r.status || 'booked'}">${escapeHtml(r.status || 'booked')}</span>
              </td>
              <td style="padding:8px; text-align:right;">€${parseFloat(r.price || 0).toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
  
  function updateDriverRidesStats(total, completed, pending, revenue) {
    if (driverRidesTotalEl) driverRidesTotalEl.textContent = total;
    if (driverRidesCompletedEl) driverRidesCompletedEl.textContent = completed;
    if (driverRidesPendingEl) driverRidesPendingEl.textContent = pending;
    if (driverRidesRevenueEl) driverRidesRevenueEl.textContent = '€' + revenue.toFixed(2);
  }
  
  function exportDriverRidesCSV() {
    const fromDate = driverRidesFromDate ? driverRidesFromDate.value : '';
    const toDate = driverRidesToDate ? driverRidesToDate.value : '';
    const driverId = driverRidesDriverSelect ? driverRidesDriverSelect.value : '';
    const statusFilter = driverRidesStatusFilter ? driverRidesStatusFilter.value : 'all';
    
    // Build CSV export URL
    const params = new URLSearchParams();
    params.append('format', 'csv');
    if (fromDate) params.append('from', fromDate);
    if (toDate) params.append('to', toDate);
    if (driverId) params.append('driverId', driverId);
    if (statusFilter !== 'all') params.append('status', statusFilter);
    
    // Download
    window.location.href = `/api/admin/bookings/export?${params.toString()}`;
  }
  
  function printDriverRidesReport() {
    window.print();
  }
  
  // Wire up Driver Rides tab controls
  if (driverRidesRefreshBtn) {
    driverRidesRefreshBtn.addEventListener('click', refreshDriverRidesList);
  }
  if (driverRidesExportBtn) {
    driverRidesExportBtn.addEventListener('click', exportDriverRidesCSV);
  }
  if (driverRidesPrintBtn) {
    driverRidesPrintBtn.addEventListener('click', printDriverRidesReport);
  }
  if (driverRidesDriverSelect) {
    driverRidesDriverSelect.addEventListener('change', refreshDriverRidesList);
  }
  if (driverRidesStatusFilter) {
    driverRidesStatusFilter.addEventListener('change', refreshDriverRidesList);
  }

  async function loadHotels(){
    if (!hotelsListEl) return;
    hotelsListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">Loading hotels…</div>';
    try{
      const res = await fetch('/api/admin/hotels', { headers: adminHeaders() });
      if (res.status === 401) { redirectToLogin(); return; }
      const data = await res.json();
      const hotels = data.hotels || [];
      renderHotelsList(hotels);
    }catch(e){
      hotelsListEl.innerHTML = '<div style="color:var(--danger)">Failed to load hotels</div>';
    }
  }

  function renderHotelsList(hotels){
    if (!hotels.length){
      hotelsListEl.innerHTML = '<div style="padding:8px;color:var(--muted)">No hotels yet.</div>';
      return;
    }
    const rows = hotels.map(h => {
      const id = h.id;
      return `<div class="card" style="padding:10px; margin:8px 0; display:grid; grid-template-columns: 1.2fr 1fr 1fr auto; gap:8px; align-items:end">
        <div>
          <label>Slug<input data-k="slug" data-id="${id}" value="${escapeHtml(h.slug)}" /></label>
        </div>
        <div>
          <label>Name<input data-k="displayName" data-id="${id}" value="${escapeHtml(h.displayName||'')}" /></label>
        </div>
        <div>
          <label>Price<label><input data-k="priceLabel" data-id="${id}" value="${escapeHtml(h.priceLabel||'')}" /></label></label>
        </div>
        <div>
          <label>Active<select data-k="active" data-id="${id}"><option value="1" ${h.active? 'selected':''}>Active</option><option value="0" ${!h.active? 'selected':''}>Inactive</option></select></label>
        </div>
        <div style="grid-column:1 / -1; display:flex; gap:8px; align-items:center; flex-wrap:wrap">
          <input type="file" accept="image/*" data-k="banner" data-id="${id}" />
          <button data-action="upload" data-id="${id}">Upload banner</button>
          <button data-action="save" data-id="${id}">Save</button>
          <button class="btn btn-ghost" data-action="delete" data-id="${id}">Delete</button>
          ${h.bannerUrl ? `<a href="${h.bannerUrl}" target="_blank">View current banner</a>` : ''}
          <a href="/hotels/${h.slug}" target="_blank" rel="noopener">Open public page</a>
          <span class="status" id="hotelStatus-${id}"></span>
        </div>
      </div>`;
    }).join('');
    hotelsListEl.innerHTML = rows;

    hotelsListEl.querySelectorAll('button[data-action="save"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await saveHotelRow(id, btn);
      });
    });
    hotelsListEl.querySelectorAll('button[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('Delete this hotel?')) return;
        await deleteHotelRow(id, btn);
      });
    });
    hotelsListEl.querySelectorAll('button[data-action="upload"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        await uploadBanner(id, btn);
      });
    });
  }

  async function saveHotelRow(id, btn){
    try{
      btn.disabled = true;
      const getVal = (k) => {
        const el = hotelsListEl.querySelector(`[data-k="${k}"][data-id="${id}"]`);
        if (!el) return undefined;
        if (k === 'active') return Number(el.value);
        return el.value.trim();
      };
      const body = {
        slug: getVal('slug'),
        displayName: getVal('displayName'),
        priceLabel: getVal('priceLabel'),
        active: getVal('active'),
      };
      const res = await fetch(`/api/admin/hotels/${id}`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify(body)
      });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to save');
      showToast('Hotel saved', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Save failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  async function deleteHotelRow(id, btn){
    try{
      btn.disabled = true;
      const res = await fetch(`/api/admin/hotels/${id}`, { method: 'DELETE', headers: adminHeaders() });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed');
      showToast('Hotel deleted', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Delete failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  async function uploadBanner(id, btn){
    try{
      btn.disabled = true;
      const fileInput = hotelsListEl.querySelector(`input[type="file"][data-k="banner"][data-id="${id}"]`);
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) { showToast('Choose an image file first', 'info'); return; }
      const fd = new FormData();
      fd.append('banner', file);
      const res = await fetch(`/api/admin/hotels/${id}/banner`, { method: 'POST', headers: { 'X-Admin-Token': ADMIN_TOKEN || '' }, body: fd });
      const data = await res.json().catch(()=>({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'Upload failed');
      showToast('Banner uploaded', 'success');
      await loadHotels();
    }catch(e){
      showToast(e.message || 'Upload failed', 'error');
    }finally{
      btn.disabled = false;
    }
  }

  if (createHotelBtn) {
    createHotelBtn.addEventListener('click', async () => {
      try{
        createHotelBtn.disabled = true;
        hotelMsgEl.textContent = '';
        const slug = hotelSlugEl.value.trim();
        const displayName = hotelNameEl.value.trim();
        const priceLabel = hotelPriceEl.value.trim();
        const active = Number(hotelActiveEl.value) === 1 ? 1 : 0;
        if (!slug || !displayName) { hotelMsgEl.textContent = 'Enter slug and display name'; createHotelBtn.disabled = false; return; }
        const res = await fetch('/api/admin/hotels', {
          method: 'POST',
          headers: adminHeaders(),
          body: JSON.stringify({ slug, displayName, priceLabel, active })
        });
        const data = await res.json().catch(()=>({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Create failed');
        hotelSlugEl.value = hotelNameEl.value = hotelPriceEl.value = '';
        hotelActiveEl.value = '1';
        hotelMsgEl.textContent = 'Created ✓';
        showToast('Hotel created', 'success');
        await loadHotels();
      }catch(e){
        hotelMsgEl.textContent = e.message || 'Create failed';
        showToast(e.message || 'Create failed', 'error');
      }finally{
        createHotelBtn.disabled = false;
      }
    });
  }

  function openModal(bk, defaultAction){
    selectedBooking = bk;
    
    // Format date more compactly
    const dateFormatted = bk.date ? new Date(bk.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
    
    bkWhen.innerHTML = `<div class="info-item">
      <span class="info-label">Date</span>
      <span class="info-value">${dateFormatted}</span>
    </div>
    <div class="info-item">
      <span class="info-label">Time</span>
      <span class="info-value">${bk.time || 'N/A'}</span>
    </div>`;
    
    bkRoute.innerHTML = `<div class="info-item">
      <span class="info-label">Pickup</span>
      <span class="info-value">${escapeHtml(bk.pickup || 'N/A')}</span>
    </div>
    <div class="info-item">
      <span class="info-label">Dropoff</span>
      <span class="info-value">${escapeHtml(bk.dropoff || 'N/A')}</span>
    </div>`;
    
    bkPassenger.innerHTML = `<div class="info-item">
      <span class="info-label">Name</span>
      <span class="info-value">${escapeHtml(bk.name || 'N/A')}</span>
    </div>
    <div class="info-item">
      <span class="info-label">Phone</span>
      <span class="info-value">${escapeHtml(bk.phone || 'N/A')}</span>
    </div>`;
    
    const notesSection = document.getElementById('bkNotesSection');
    if (bk.notes) {
      bkNotes.innerHTML = `<div class="info-item">
        <span class="info-value">${escapeHtml(bk.notes)}</span>
      </div>`;
      if (notesSection) notesSection.style.display = '';
    } else {
      if (notesSection) notesSection.style.display = 'none';
    }

    // Reservation or Order code display
    {
      const code = bk.reservationNumber || bk.orderId || '';
      if (resNoEl) resNoEl.textContent = code;
      if (resWrap) resWrap.style.display = code ? '' : 'none';
    }

    if (copyResBtn) {
      copyResBtn.onclick = async () => {
        const code = resNoEl.textContent.trim();
        if (!code) return;
        try { await navigator.clipboard.writeText(code); } catch {}
      };
    }

    // Driver select
    driverSelect.innerHTML = `<option value="">Unassigned</option>` +
      drivers.map(d => `<option value="${d.id}">${d.name}${d.phone?` (${d.phone})`:''}</option>`).join('');
    driverSelect.value = bk.driverId || '';

    markCompletedBtn.disabled = bk.status === 'cancelled';
    saveAssignBtn.disabled = bk.status === 'cancelled';

    if (confirmBtn) {
      confirmBtn.disabled = bk.status === 'cancelled' || !!bk.reservationNumber;
      confirmBtn.onclick = async () => {
        try{
          confirmBtn.disabled = true;
          const res = await fetch(`/api/admin/bookings/${bk.id}/confirm`, {
            method: 'POST',
            headers: adminHeaders()
          });
          if (res.status === 401) { redirectToLogin(); return; }
          const data = await res.json().catch(()=>({}));
          if (!res.ok || !data.ok) throw new Error(data.error || 'Confirm failed');
          // Update UI
          resNoEl.textContent = data.reservationNumber || '';
          if (resWrap) resWrap.style.display = '';
          confirmBtn.disabled = true;
          showToast('Reservation number generated', 'success');
          await refresh();
        }catch(e){ showToast(e.message || 'Failed to confirm', 'error'); }
        finally { /* keep disabled if success to prevent repeat */ if (!resNoEl.textContent) confirmBtn.disabled = false; }
      };
    }

    saveAssignBtn.onclick = async () => {
      try{
        saveAssignBtn.disabled = true;
        markCompletedBtn.disabled = true;
        const driverId = driverSelect.value ? Number(driverSelect.value) : null;
        const res = await fetch(`/api/admin/bookings/${bk.id}/assign`, {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({ driverId })
        });
        if (res.status === 401) { redirectToLogin(); return; }
        if (!res.ok) throw new Error('Assign failed');
        showToast('Assignment saved', 'success');
        await refresh();
        modal.close();
      }catch(e){ showToast(e.message || 'Failed to assign', 'error'); }
      finally { saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
    };

    markCompletedBtn.onclick = async () => {
      try{
        saveAssignBtn.disabled = true;
        markCompletedBtn.disabled = true;
        const res = await fetch(`/api/admin/bookings/${bk.id}/status`, {
          method: 'PATCH',
          headers: adminHeaders(),
          body: JSON.stringify({ status: 'completed' })
        });
        if (res.status === 401) { redirectToLogin(); return; }
        if (!res.ok) throw new Error('Update failed');
        showToast('Marked as completed', 'success');
        await refresh();
        modal.close();
      }catch(e){ showToast(e.message || 'Failed to update', 'error'); }
      finally { saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
    };

    if (cancelBookingBtn) {
      cancelBookingBtn.disabled = bk.status === 'cancelled';
      cancelBookingBtn.onclick = async () => {
        try{
          if (!confirm('Cancel this booking?')) return;
          cancelBookingBtn.disabled = true;
          saveAssignBtn.disabled = true;
          markCompletedBtn.disabled = true;
          const res = await fetch(`/api/admin/bookings/${bk.id}/status`, {
            method: 'PATCH',
            headers: adminHeaders(),
            body: JSON.stringify({ status: 'cancelled' })
          });
          if (res.status === 401) { redirectToLogin(); return; }
          if (!res.ok) throw new Error('Cancel failed');
          showToast('Booking cancelled', 'success');
          await refresh();
          modal.close();
        }catch(e){ showToast(e.message || 'Failed to cancel', 'error'); }
        finally { cancelBookingBtn.disabled = false; saveAssignBtn.disabled = false; markCompletedBtn.disabled = false; }
      };
    }

    // WhatsApp button - send message to passenger
    if (whatsappContactBtn) {
      whatsappContactBtn.onclick = () => {
        if (!bk.phone) {
          showToast('Phone number not available', 'error');
          return;
        }
        
        // Format phone number (remove all non-digits)
        let phoneNumber = bk.phone.replace(/\D/g, '');
        // If doesn't start with country code, assume Albania +355
        if (!phoneNumber.startsWith('355') && phoneNumber.length < 12) {
          phoneNumber = '355' + phoneNumber;
        }
        
        // Create WhatsApp message with booking details
        let message = `Hello ${bk.name || 'there'},\n\n`;
        message += `Your taxi booking details:\n\n`;
        message += `📅 Date: ${dateFormatted}\n`;
        message += `⏰ Time: ${bk.time || 'N/A'}\n`;
        message += `📍 Pickup: ${bk.pickup || 'N/A'}\n`;
        message += `📍 Dropoff: ${bk.dropoff || 'N/A'}\n`;
        if (bk.reservationNumber) {
          message += `🔖 Reservation: ${bk.reservationNumber}\n`;
        }
        if (bk.orderId) {
          message += `📋 Order ID: ${bk.orderId}\n`;
        }
        if (bk.flightNumber) {
          message += `✈️ Flight: ${bk.flightNumber}\n`;
        }
        if (bk.driverName) {
          message += `👤 Driver: ${bk.driverName}\n`;
          // Add car type and plate if available
          if (bk.driverCar) {
            message += `🚗 Car: ${bk.driverCar}\n`;
          }
          if (bk.driverCarPlate) {
            message += `🔢 Plate: ${bk.driverCarPlate}\n`;
          }
        }
        message += `\nThank you for choosing Flex Taxi!`;
        
        const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
      };
    }

    modal.showModal();
    
    // Handle default action
    if (defaultAction === 'driver') {
      // Focus on driver select dropdown
      setTimeout(() => driverSelect.focus(), 100);
    } else if (defaultAction === 'confirm') {
      // Auto-click confirm button if available
      if (confirmBtn && !confirmBtn.disabled) {
        setTimeout(() => confirmBtn.click(), 100);
      }
    }
    
    // Add close button handlers
    const closeBtn = modal.querySelector('.modal-close');
    const footerCloseBtn = modal.querySelector('button[value="close"]');
    
    if (closeBtn) {
      closeBtn.onclick = () => {
        modal.close();
      };
    }
    
    if (footerCloseBtn) {
      footerCloseBtn.onclick = () => {
        modal.close();
      };
    }
  }
})();


// Settings API helpers
async function loadSettings(){
  try{
    if (!defaultPriceLabelEl) return;
    const res = await fetch('/api/admin/settings', { headers: adminHeaders() });
    if (res.status === 401) { redirectToLogin(); return; }
    const data = await res.json().catch(()=>({}));
    const price = data?.settings?.priceLabel || '';
    defaultPriceLabelEl.value = price;
  }catch(e){
    console.warn('Failed to load settings', e);
    if (settingsMsgEl) settingsMsgEl.textContent = 'Failed to load settings';
  }
}

async function saveSettings(){
  try{
    if (!defaultPriceLabelEl) return;
    if (settingsMsgEl) settingsMsgEl.textContent = '';
    const priceLabel = defaultPriceLabelEl.value.trim();
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: adminHeaders(),
      body: JSON.stringify({ priceLabel })
    });
    const data = await res.json().catch(()=>({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed');
    showToast('Settings saved', 'success');
  }catch(e){
    showToast(e.message || 'Failed to save settings', 'error');
    if (settingsMsgEl) settingsMsgEl.textContent = e.message || 'Failed to save settings';
  }
}
