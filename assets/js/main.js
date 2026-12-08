(function($) {
  
  "use strict";  

  $(function() {


  // Sticky Nav
    $(window).on('scroll', function() {
        if ($(window).scrollTop() > 200) {
            $('.scrolling-navbar').addClass('top-nav-collapse');
        } else {
            $('.scrolling-navbar').removeClass('top-nav-collapse');
        }
    });

    /* ==========================================================================
       countdown timer
       ========================================================================== */
     jQuery('#clock').countdown('2018/06/21',function(event){
      var $this=jQuery(this).html(event.strftime(''
      +'<div class="time-entry days"><span>%-D</span> Days</div> '
      +'<div class="time-entry hours"><span>%H</span> Hours</div> '
      +'<div class="time-entry minutes"><span>%M</span> Minutes</div> '
      +'<div class="time-entry seconds"><span>%S</span> Seconds</div> '));
    });

    /* slicknav mobile menu active  */
    $('.mobile-menu').slicknav({
        prependTo: '.navbar-header',
        parentTag: 'liner',
        allowParentLinks: true,
        duplicate: true,
        label: '',
      });

      /* WOW Scroll Spy
    ========================================================*/
     var wow = new WOW({
      //disabled for mobile
        mobile: false
    });
    wow.init();

    /* Nivo Lightbox 
    ========================================================*/
    $('.lightbox').nivoLightbox({
        effect: 'fadeScale',
        keyboardNav: true,
      });



    /* Back Top Link active
    ========================================================*/
      var offset = 200;
      var duration = 500;
      $(window).scroll(function() {
        if ($(this).scrollTop() > offset) {
          $('.back-to-top').fadeIn(400);
        } else {
          $('.back-to-top').fadeOut(400);
        }
      });

      $('.back-to-top').on('click',function(event) {
        event.preventDefault();
        $('html, body').animate({
          scrollTop: 0
        }, 600);
        return false;
      });

  });
  $(document).ready(function() {
    $(".click123").click(function()
		{
			var href=$(this).attr("href");
			var pos= $(href).offset().top;
			$("html,body").animate({scrollTop:pos},1000);
			return false;
		}
	);
});      


  /* fetch the neighbouring slide's lazy photo before it is needed */
  $(function () {
    var warm = function (c) {
      var $i = $(c).find('.carousel-item'), n = $i.index($i.filter('.active'));
      $i.eq((n + 1) % $i.length).find('img').attr('loading', 'eager');
    };
    $('.carousel').on('slid.bs.carousel', function () { warm(this); });
    $(window).on('load', function () { $('.carousel').not('.his-car').each(function () { warm(this); }); });
  });

  /* v3: swipe and photo counter for carousels */
  $(function () {
    $('.carousel').each(function () {
      var $c = $(this), x0 = null, y0 = null;
      this.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      this.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) $c.carousel(dx < 0 ? 'next' : 'prev');
        x0 = null;
      }, { passive: true });
    });
    $('.his-car').each(function () {
      var $c = $(this), n = $c.find('.carousel-item').length, $t = $c.find('.his-count');
      $c.on('slid.bs.carousel', function () { $t.text(($c.find('.carousel-item.active').index() + 1) + ' / ' + n); });
    });
  });
}(jQuery));